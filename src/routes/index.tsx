import { createFileRoute } from "@tanstack/react-router";
import { TunerScreen } from "@/components/tuner/tuner-screen";

export const Route = createFileRoute("/")({
  component: TunerScreen,
});
