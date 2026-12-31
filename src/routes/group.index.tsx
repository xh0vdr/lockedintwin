import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/group/")({
  beforeLoad: () => { throw redirect({ to: "/circle", search: { tab: "challenges" }, statusCode: 301 }); },
});
