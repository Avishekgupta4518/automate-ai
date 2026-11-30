import React from "react";
import {
  Workflow,
  ArrowLeft,
  Zap,
  Crown,
  Users,
  Sparkles,
  Coins,
  Check,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const plans = [
  {
    id: "starter",
    name: "Starter",
    description: "Try AutoMate AI and explore the possibilities.",
    price: "Free",
    credits: 100,
    icon: Zap,
    features: [
      "100 free credits",
      "Basic AI chat",
      "Explore AI agents",
      "Standard access",
    ],
    buttonText: "Current Plan",
    disabled: true,
  },
  {
    id: "pro",
    name: "Pro",
    description: "For developers who want to do more with AI.",
    price: 299,
    credits: 500,
    icon: Crown,
    features: [
      "500 credits",
      "Advanced AI conversations",
      "Access to AI tools",
      "Automate everyday tasks",
      "One-time payment",
    ],
    buttonText: "Get Pro",
    popular: true,
    disabled: false,
  },
  {
    id: "team",
    name: "Team",
    description: "More credits for demanding AI workflows.",
    price: 799,
    credits: 2000,
    icon: Users,
    features: [
      "2,000 credits",
      "Advanced AI conversations",
      "Access to AI tools",
      "Run complex workflows",
      "One-time payment",
    ],
    buttonText: "Get Team",
    disabled: false,
  },
];

const cardBase = "border border-white/10 bg-white/3";

const Pricing = () => {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] pb-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]"
      />

      <div className="relative z-10 text-white">
        <header className="flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-white text-zinc-900">
              <Workflow size={17} />
            </span>
            <span className="text-sm font-medium tracking-tight">
              Automate AI
            </span>
          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft size={14} />
            <span>Back to chat</span>
          </Link>
        </header>

        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <Badge
              variant="outline"
              className="mb-5 rounded-full border-white/10 bg-white/5 px-3 py-1 text-zinc-300 backdrop-blur-xl"
            >
              <Sparkles className="mr-2 h-3.5 w-3.5 text-violet-300" />
              Simple, transparent pricing
            </Badge>

            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
              Unlock more with{" "}
              <span className="text-violet-300/90">AutoMate AI.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-zinc-500 sm:text-base">
              Get the credits you need to chat with AI, use powerful tools, and
              automate your everyday tasks.
            </p>
          </div>

          <div className="grid items-stretch gap-5 pt-3 md:grid-cols-3">
            {plans.map((plan) => {
              const Icon = plan.icon;
              return (
                <div key={plan.id} className="relative flex">
                  {plan.popular && (
                    <Badge className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border-0 bg-white px-3 py-1 text-zinc-900 hover:bg-white">
                      Most Popular
                    </Badge>
                  )}

                  <Card
                    className={`flex w-full flex-col gap-0 rounded-3xl border py-0 text-white shadow-none transition duration-300 hover:-translate-y-1 ${
                      plan.popular
                        ? "border-white/40 bg-white/[0.06] shadow-[0_0_40px_rgba(139,92,246,0.08)]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20"
                    }`}
                  >
                    <CardHeader className="px-6 pb-5 pt-8">
                      <div
                        className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl ${
                          plan.popular
                            ? "border border-white/10 bg-white text-zinc-900"
                            : "border border-white/10 bg-white/[0.06] text-zinc-300"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>

                      <CardTitle className="text-xl font-semibold text-white">
                        {plan.name}
                      </CardTitle>

                      <CardDescription className="min-h-10 text-sm leading-5 text-zinc-500">
                        {plan.description}
                      </CardDescription>

                      <div className="flex items-baseline gap-1 pt-3">
                        {plan.price !== "Free" && (
                          <span className="text-lg text-zinc-400">₹</span>
                        )}

                        <span className="text-4xl font-semibold tracking-tight text-white">
                          {plan.price}
                        </span>

                        {plan.price !== "Free" && (
                          <span className="text-sm text-zinc-500">/ once</span>
                        )}
                      </div>

                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/20 px-3 py-3">
                        <Coins className="h-4 w-4 text-violet-300" />
                        <span className="text-sm font-medium text-zinc-200">
                          {plan.credits.toLocaleString("en-IN")} credits
                        </span>
                      </div>
                    </CardHeader>

                    <Separator className="bg-white/8" />

                    <CardContent className="flex-1 px-6 pb-6">
                      <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        What's included
                      </p>

                      <ul className="space-y-4">
                        {plan.features.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-start gap-3 text-sm text-zinc-300"
                          >
                            <Check
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                plan.popular ? "text-white" : "text-zinc-500"
                              }`}
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                    <CardFooter className="border-0 !bg-transparent px-6 pb-6 pt-0">
                      <Button
                        variant={plan.popular ? "default" : "outline"}
                        disabled={plan.disabled}
                        className={`h-11 w-full rounded-xl font-medium disabled:opacity-100 ${
                          plan.popular
                            ? "border-0 bg-white text-zinc-900 hover:bg-zinc-200"
                            : "border border-white/10 bg-white/[0.05] text-white hover:bg-white/10 disabled:bg-white/[0.03] disabled:text-zinc-500"
                        }`}
                      >
                        {plan.buttonText}
                        {!plan.disabled && (
                          <ArrowRight className="ml-2 h-4 w-4" />
                        )}
                      </Button>
                    </CardFooter>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
