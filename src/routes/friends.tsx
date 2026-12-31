import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/friends")({
  beforeLoad: () => { throw redirect({ to: "/circle", search: { tab: "friends" }, statusCode: 301 }); },
});
