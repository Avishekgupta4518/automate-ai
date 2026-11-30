import React, { useRef, useState } from "react";
import {
  Bot,
  LogOut,
  Plus,
  Settings2,
  Workflow,
  UserRound,
  ImagePlus,
  ChevronDown,
  Check,
  ArrowUpIcon,
  Calendar,
  Mail,
  Coins,
  X,
  Trash2
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import AssistantMessage from "@/components/assistant-message";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "@/features/auth";
import { agentChat, agentResume, chat } from "@/features/chat";
import { setUserData } from "@/redux/userSlice";
import { setSelectedAgent } from "@/redux/agentSlice";
import { FaInstagram, FaMoneyBill } from "react-icons/fa";

const hideScrollbar =
  "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

const darkPanel =
  "border border-white/10 bg-white/4 shadow-[0_20px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl";

const menuContent =
  "rounded-2xl border border-white/10 bg-[#1d2026]/95 p-1.5 text-zinc-100 shadow-2xl shadow-black/50 backdrop-blur-xl";

const menuItem = "rounded-xl text-zinc-300 focus:bg-white/10 focus:text-white";

const menuSeparator = "bg-white/10";

const iconBtn =
  "size-9 rounded-xl border border-white/10 bg-white/5 p-0 text-zinc-300 hover:bg-white/10 hover:text-white";

const whiteBtn =
  "rounded-xl border-0 bg-white text-zinc-900 hover:bg-zinc-200 hover:text-zinc-900";

function Home() {
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const { userData } = useSelector((state) => state.user);
  const { agents = [], selectedAgent } = useSelector((state) => state.agent);
  const [message, setMessage] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);

  const [pendingApproval, setPendingApproval] = useState(null);
  const [approvalLoading, setApprovalLoading] = useState(false);
  const fileInputRef = useRef(null);

  const dispatch = useDispatch();

  const selectedAgentId =
    typeof selectedAgent === "object" ? selectedAgent?._id : selectedAgent;

  const currentAgent = agents.find(
    (agent) =>
      String(agent?._id) === String(selectedAgentId) ||
      agent?.name === selectedAgent,
  );

  const handleSelectAgent = (agent) => {
    if (!agent?._id) return;

    dispatch(setSelectedAgent(String(agent._id)));
    setMessages([]);
  };

  const handleLogout = async () => {
    setLogoutLoading(true);
    await logout();
    dispatch(setUserData(null));
    setLogoutLoading(false);
  };

  const handleSelectImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Please select a valid image file.",
        },
      ]);
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setUploadedImage(null);
  };

  const uploadToCloudinary = async () => {
    if (uploadedImage?.secure_url) return uploadedImage;

    if (!selectedImage) return null;

    const cloudinaryCloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const cloudinaryUploadPreset = import.meta.env
      .VITE_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudinaryCloudName || !cloudinaryUploadPreset) {
      throw new Error(
        "Cloudinary config missing. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in frontend .env.",
      );
    }

    setImageUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedImage);
      formData.append("upload_preset", cloudinaryUploadPreset);
      formData.append("folder", "automate-ai/instagram");
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        },
      );

      const data = await response.json();
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || "Image upload failed.");
      }
      const image = {
        secure_url: data.secure_url,
        public_id: data.public_id,
        width: data.width,
        height: data.height,
        format: data.format,
      };

      setUploadedImage(image);
      return image;
    } catch (error) {
      setImageUploading(false);
      console.error("Cloudinary upload error:", error);
      throw error;
    }
  };

  const clearSelectedImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setSelectedImage(null);
    setImagePreview("");
    setUploadedImage(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const createPendingApproval = (res) => {
    const approvalData = res?.interrupts?.[0]?.value;
    if (!approvalData) {
      return false;
    }

    if (approvalData.type === "email_approval") {
      setPendingApproval({
        type: "email",
        email: {
          to: approvalData.email?.to ?? "",
          subject: approvalData.email?.subject ?? "",
          body: approvalData.email?.body ?? "",
        },
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            approvalData?.message ||
            "Please review and approve sending this email.",
        },
      ]);

      return true;
    }

    if (approvalData.type === "calendar_event_approval") {
      setPendingApproval({
        type: "calender",
        event: {
          summary: approvalData.event?.summary ?? "",
          description: approvalData.event?.description ?? "",
          startDateTime: approvalData.event?.startDateTime ?? "",
          endDateTime: approvalData.event?.endDateTime ?? "",
          timeZone: approvalData.event?.timeZone ?? "Asia/Kathmandu",
        },
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            approvalData?.message ||
            "Please review and approve creating this calendar event.",
        },
      ]);

      return true;
    }

    if (approvalData.type === "instagram_post_approval") {
      setPendingApproval({
        type: "instagram",
        post: {
          imageUrl: approvalData.post?.imageUrl ?? "",
          caption: approvalData.post?.caption ?? "",
        },
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            approvalData?.message ||
            "Please review and approve publishing this Instagram post.",
        },
      ]);

      return true;
    }
    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      (!message.trim() && !selectedImage) ||
      aiLoading ||
      imageUploading ||
      pendingApproval ||
      approvalLoading
    ) {
      return;
    }

    const userMessage = message.trim();

    setAiLoading(true);

    try {
      let image = uploadedImage;

      if (selectedImage && !image?.secure_url) {
        setImageUploading(true);
        image = await uploadToCloudinary();
      }

      let finalMessage = userMessage;

      if (image?.secure_url) {
        finalMessage += `\n\nImage URL: ${image.secure_url}`;
        finalMessage += `\nImage public ID: ${image.public_id || ""}`;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "user",
          content: finalMessage,
          ...(image?.secure_url ? { image_url: image.secure_url } : {}),
        },
      ]);

      setMessage("");
      clearSelectedImage();

      const res = selectedAgent
        ? await agentChat(finalMessage, selectedAgent)
        : await chat(finalMessage);

      if (res?.interrupted && createPendingApproval(res)) {
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            res?.aiResponse ||
            res?.response?.data?.message ||
            "Something went wrong.",
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error?.response?.data?.message ||
            error?.message ||
            "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setAiLoading(false);
      setImageUploading(false);
    }
  };

  const renderApprovalDetails = () => {
    if (!pendingApproval) return null;

    if (pendingApproval.type === "email") {
      return (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 text-zinc-900 shadow-[0_16px_40px_rgba(0,0,0,0.2)]">
          <div className="border-b border-zinc-200 px-5 py-4">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Subject
            </p>
            <h4 className="wrap-break-word text-base font-semibold leading-6">
              {pendingApproval.email?.subject || "No subject"}
            </h4>
          </div>

          <div className="flex items-start gap-3 border-b border-zinc-200 px-5 py-3.5">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-700">
              <Mail className="size-4" />
            </div>
            <div className="min-w-0 pt-0.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                To
              </p>
              <p className="mt-0.5 break-all text-sm font-medium text-zinc-800">
                {pendingApproval.email?.to || "Recipient not provided"}
              </p>
            </div>
          </div>

          <div className="px-5 py-5">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Message
            </p>
            <p className="min-h-16 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-zinc-700">
              {pendingApproval.email?.body || "No message"}
            </p>
          </div>
        </div>
      );
    }

    if (pendingApproval.type === "calender") {
      return (
        <div className="space-y-3 rounded-xl border border-white/6 bg-black/20 p-3.5">
          <div>
            <p className="mb-1 text-xs text-zinc-500">Event</p>
            <p className="text-sm text-white">
              {pendingApproval.event?.summary || "Untitled event"}
            </p>
          </div>

          <div>
            <p className="mb-1 text-xs text-zinc-500">Description</p>
            <p className="whitespace-pre-wrap text-sm text-zinc-300">
              {pendingApproval.event?.description || "No description"}
            </p>
          </div>

          <div>
            <p className="mb-1 text-xs text-zinc-500">Start</p>
            <p className="text-sm text-white">
              {pendingApproval.event?.startDateTime || "Not provided"}
            </p>
          </div>

          <div>
            <p className="mb-1 text-xs text-zinc-500">End</p>
            <p className="text-sm text-white">
              {pendingApproval.event?.endDateTime || "Not provided"}
            </p>
          </div>

          <div>
            <p className="mb-1 text-xs text-zinc-500">Timezone</p>
            <p className="text-sm text-white">
              {pendingApproval.event?.timeZone || "Asia/Kathmandu"}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3 rounded-xl border border-white/6 bg-black/20 p-3.5">
        <div>
          <p className="mb-1 text-xs text-zinc-500">Instagram Image</p>
          {pendingApproval.post?.imageUrl ? (
            <img
              src={pendingApproval.post.imageUrl}
              alt="Instagram post preview"
              className="max-h-64 w-full rounded-lg object-cover"
            />
          ) : (
            <p className="text-sm text-zinc-400">No image provided</p>
          )}
        </div>

        <div>
          <p className="mb-1 text-xs text-zinc-500">Caption</p>
          <p className="whitespace-pre-wrap wrap-break-word text-sm text-white">
            {pendingApproval.post?.caption || "No caption"}
          </p>
        </div>
      </div>
    );
  };

  const handleApproval = async (approved) => {
    try {
      if (!pendingApproval || approvalLoading) return;
      setApprovalLoading(true);
      const res = await agentResume({
        approved,
        agent: selectedAgent,
      });
      if (res?.interrupted && createPendingApproval(res)) {
        clearSelectedImage();
        return;
      }
      setMessage("");
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            res?.aiResponse ||
            (approved
              ? pendingApproval.type === "instagram"
                ? "Instagram publish workflow resumed. Verify the publish result above."
                : "Approval process complete. Verify the action status."
              : "Action reject kar di gayi hai."),
        },
      ]);

      setPendingApproval(null);
      setApprovalLoading(false);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error?.response?.data?.message ||
            error?.message ||
            "Failed to process approval.",
        },
      ]);
      setPendingApproval(null);
    } finally {
      setApprovalLoading(false);
    }
  };

  const handleNewChat = () => {
    if (aiLoading || imageUploading || approvalLoading) return;
    setMessages([]);
    setMessage("");
    setSelectedImage(null);
  };

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]"
      />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <header className="z-30 flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-white text-zinc-900">
              <Workflow size={17} />
            </span>

            <span className="text-sm font-medium tracking-tight">
              Automate AI
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className={iconBtn}>
                  <Workflow size={17} />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className={`w-56 ${menuContent}`}
              >
                <DropdownMenuItem asChild className={menuItem}>
                  <Link
                    to="/agents"
                    className="flex items-center gap-2.5 py-2.5"
                  >
                    <Bot size={17} />
                    My Agents
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator className={menuSeparator} />

                <DropdownMenuItem asChild className={menuItem}>
                  <Link
                    to="/agents/new"
                    className="flex items-center gap-2.5 py-2.5"
                  >
                    <Plus size={17} />
                    Create New Agent
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator className={menuSeparator} />

                <DropdownMenuItem asChild className={menuItem}>
                  <Link
                    to="/integration"
                    className="flex items-center gap-2.5 py-2.5"
                  >
                    <Settings2 size={17} />
                    Integration
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator className={menuSeparator} />

                <DropdownMenuItem asChild className={menuItem}>
                  <Link
                    to="/pricing"
                    className="flex items-center gap-2.5 py-2.5"
                  >
                    <Coins size={17} />
                    Pricing
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open profile menu"
                  className="flex size-9 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5"
                >
                  {userData?.profilePicture ? (
                    <img
                      src={userData.profilePicture}
                      alt="Profile"
                      referrerPolicy="no-referrer"
                      className="size-full object-cover"
                    />
                  ) : (
                    <UserRound size={17} className="text-zinc-300" />
                  )}
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className={`w-64 ${menuContent}`}
              >
                <div className="flex items-center gap-3 px-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {userData?.name || "User"}
                    </p>

                    <p className="truncate text-xs text-zinc-500">
                      {userData?.email || "email"}
                    </p>
                  </div>
                </div>

                <DropdownMenuSeparator className={menuSeparator} />

                <DropdownMenuItem asChild className={menuItem}>
                  <Link
                    to="/agents/new"
                    className="flex items-center gap-2.5 py-2.5"
                  >
                    <Plus size={17} />
                    Create New Agent
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator className={menuSeparator} />

                <DropdownMenuItem
                  onSelect={handleLogout}
                  disabled={logoutLoading}
                  className="cursor-pointer gap-2.5 rounded-xl py-2.5 text-red-400 focus:bg-red-500/10 focus:text-red-400"
                >
                  <LogOut size={16} />
                  {logoutLoading ? "Logging out..." : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">
          <section className="flex min-h-0 flex-1 flex-col">
            <div className={`min-h-0 flex-1 overflow-y-auto ${hideScrollbar}`}>
              <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6">
                {messages.length === 0 && (
                  <div className="flex flex-1 flex-col items-center justify-center pb-8 text-center">
                    <div className="mb-7 grid size-14 place-items-center rounded-2xl bg-white text-zinc-900">
                      <Workflow size={26} />
                    </div>

                    <p className="text-base font-medium text-violet-300/80">
                      Hi, {userData?.name || "User"}
                    </p>

                    <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                      Can I help you with anything?
                    </h1>

                    <p className="mt-4 max-w-sm text-xs leading-5 text-zinc-500">
                      {currentAgent
                        ? `You are chatting with ${currentAgent.name}.`
                        : "Ask questions, automate tasks, or upload an image to prepare an Instagram post."}
                    </p>
                  </div>
                )}

                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {message.role === "assistant" && (
                      <div className="mr-3 mt-1 grid size-8 shrink-0 place-items-center rounded-lg bg-white text-zinc-900">
                        <Workflow size={15} />
                      </div>
                    )}

                    <div
                      className={`max-w-[90%] wrap-break-word px-4 py-3 text-sm leading-7 sm:max-w-[80%] ${
                        message.role === "user"
                          ? `rounded-2xl rounded-br-md text-white ${darkPanel}`
                          : "text-zinc-200"
                      }`}
                    >
                      {message?.image_url && (
                        <img
                          src={message.image_url}
                          alt="Attached image"
                          className="mb-3 max-h-64 rounded-lg object-contain"
                        />
                      )}
                      {message.role === "assistant" ? (
                        <AssistantMessage content={message.content} />
                      ) : (
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      )}
                    </div>
                  </div>
                ))}

                {pendingApproval && (
                  <div
                    className={`rounded-2xl p-4 ${darkPanel} ${
                      pendingApproval.type === "email"
                        ? "border-amber-400/20"
                        : ""
                    }`}
                  >
                    <div className="mb-4 flex items-center gap-3">
                      <div
                        className={`flex size-10 items-center justify-center rounded-xl ${
                          pendingApproval.type === "calender"
                            ? "bg-violet-400/10"
                            : pendingApproval.type === "instagram"
                              ? "bg-pink-400/10"
                              : "bg-amber-400/10"
                        }`}
                      >
                        {pendingApproval.type === "calender" ? (
                          <Calendar className="size-5 text-violet-400" />
                        ) : pendingApproval.type === "instagram" ? (
                          <FaInstagram className="size-5 text-pink-400" />
                        ) : (
                          <Mail className="size-5 text-amber-400" />
                        )}
                      </div>

                      <div>
                        {pendingApproval.type === "email" && (
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
                            Draft preview · confirm before sending
                          </p>
                        )}
                        <h3 className="text-sm font-semibold">
                          {pendingApproval.type === "calender"
                            ? "Calendar Approval Required"
                            : pendingApproval.type === "instagram"
                              ? "Instagram Publish Approval"
                              : "Review email draft"}
                        </h3>
                        <p className="text-xs text-zinc-400">
                          {pendingApproval.type === "instagram"
                            ? "Review the image and caption before publishing."
                            : pendingApproval.type === "calender"
                              ? "Review the event before creating it."
                              : "Review the email before sending."}
                        </p>
                      </div>
                    </div>

                    {renderApprovalDetails()}

                    <div className="mt-4 flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={approvalLoading}
                        onClick={() => handleApproval(false)}
                        className="rounded-xl border-red-500/25 bg-transparent text-red-400 hover:bg-red-500/10 hover:text-red-300"
                      >
                        <X className="mr-2 size-4" />
                        {approvalLoading ? "Processing..." : "Reject"}
                      </Button>

                      <Button
                        type="button"
                        disabled={approvalLoading}
                        onClick={() => handleApproval(true)}
                        className={whiteBtn}
                      >
                        <Check className="mr-2 size-4" />
                        {approvalLoading
                          ? "Processing..."
                          : pendingApproval.type === "calender"
                            ? "Approve & Create"
                            : pendingApproval.type === "instagram"
                              ? "Approve & Publish"
                              : "Send email"}
                      </Button>
                    </div>
                  </div>
                )}

                {aiLoading && (
                  <div className="flex items-center gap-3">
                    <div className="grid size-8 place-items-center rounded-lg bg-white text-zinc-900">
                      <Workflow size={15} className="animate-pulse" />
                    </div>

                    <div className="text-sm text-zinc-400">
                      {imageUploading
                        ? "Uploading image to Cloudinary..."
                        : "Automate AI is thinking..."}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="z-20 w-full shrink-0 px-3 pb-3 pt-2 sm:px-5 sm:pb-4">
              <form
                onSubmit={handleSubmit}
                className={`mx-auto w-full max-w-2xl rounded-2xl border p-3 transition-colors focus-within:border-white/25 ${darkPanel}`}
              >
                {imagePreview && (
                  <div className="mb-3 flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-2.5">
                    <img
                      src={imagePreview}
                      alt="Selected upload preview"
                      className="size-20 rounded-lg object-cover"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs text-zinc-300">
                        {selectedImage?.name}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {uploadedImage
                          ? "Uploaded to Cloudinary"
                          : "Will upload to Cloudinary when sent"}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove image"
                        onClick={clearSelectedImage}
                        className="size-8 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </div>
                )}
                <Textarea
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                  value={message}
                  placeholder="Ask me anything..."
                  className={`min-h-20 resize-none border-0 bg-transparent! px-2 py-1.5 text-sm text-white shadow-none placeholder:text-zinc-500 focus-visible:ring-0 ${hideScrollbar}`}
                />

                <div className="flex items-center justify-between gap-3 pt-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Button
                      onClick={() => fileInputRef.current.click()}
                      type="button"
                      variant="ghost"
                      aria-label="Attach image"
                      title="Attach image"
                      className="size-8 rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={(e) => handleSelectImage(e)}
                        hidden
                      />
                      <ImagePlus size={17} />
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          className="h-8 max-w-48 gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
                        >
                          <Bot size={16} />

                          <span className="truncate">
                            {currentAgent?.name || "No Agent"}
                          </span>

                          <ChevronDown size={14} />
                        </Button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent
                        align="start"
                        side="top"
                        className={`mb-2 w-60 ${menuContent}`}
                      >
                        {agents.length === 0 && (
                          <DropdownMenuItem disabled className={menuItem}>
                            No Agent Found
                          </DropdownMenuItem>
                        )}

                        {agents.map((agent) => {
                          const isSelected =
                            String(selectedAgentId) === String(agent._id);

                          return (
                            <DropdownMenuItem
                              key={agent._id}
                              onClick={() => handleSelectAgent(agent)}
                              className={`cursor-pointer gap-2 ${menuItem}`}
                            >
                              <Bot
                                size={15}
                                className="shrink-0 text-violet-300"
                              />

                              <span className="truncate">{agent.name}</span>

                              {isSelected && (
                                <Check
                                  size={15}
                                  className="ml-auto shrink-0 text-emerald-400"
                                />
                              )}
                            </DropdownMenuItem>
                          );
                        })}

                        <DropdownMenuSeparator className={menuSeparator} />

                        <DropdownMenuItem asChild className={menuItem}>
                          <Link
                            to="/agents/new"
                            className="flex items-center gap-2"
                          >
                            <Plus size={15} />
                            Create New Agent
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={aiLoading || approvalLoading || imageUploading}
                      onClick={handleNewChat}
                      className="h-8 rounded-lg px-3 text-xs text-zinc-400 hover:bg-white/10 hover:text-white"
                    >
                      New Chat
                    </Button>
                    <Button
                      type="submit"
                      disabled={
                        pendingApproval ||
                        imageUploading ||
                        !message.trim() ||
                        aiLoading
                      }
                      size="icon"
                      aria-label="Send message"
                      className={`size-8 shrink-0 ${whiteBtn} disabled:bg-white/10 disabled:text-zinc-500`}
                    >
                      <ArrowUpIcon size={16} />
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default Home;
