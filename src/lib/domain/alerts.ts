export type Alert = { title: string; body: string; to: string; search?: Record<string, string>; tag: string };

/** One wording and one destination per alert, for the Alerts screen and the phone alert alike. */
export function describeAlert(id: string, type: string, data: Record<string, unknown> | null): Alert {
  const d = data ?? {};
  const str = (key: string) => (typeof d[key] === "string" || typeof d[key] === "number" ? String(d[key]) : "");
  const who = str("actor_username") ? `@${str("actor_username")}` : "Someone";
  const goal = str("goal_title") ? `“${str("goal_title")}”` : "a commitment";
  const group = str("challenge_title") ? `“${str("challenge_title")}”` : "a group challenge";
  const lock = str("goal_id") ? `/lock/${str("goal_id")}` : "/";
  const challenge = str("challenge_id") ? `/group/${str("challenge_id")}` : "/circle";
  const daily = { to: "/", search: { tab: "daily" } };
  const requests = { to: "/circle", search: { tab: "requests" } };
  switch (type) {
    case "friend_sealed":
      return { title: "New receipt", body: `${who} sealed something for ${goal}`, to: lock, tag: `seal-${str("post_id")}` };
    case "friend_added_to_seal":
      return { title: "Another receipt", body: `${who} sealed more for ${goal}`, to: lock, tag: `seal-${str("post_id")}` };
    case "encouraged":
      return { title: "Encouragement", body: `${who} is cheering you on for ${str("challenge_id") ? `“${str("goal_title")}”` : goal}`, to: str("challenge_id") ? challenge : lock, tag: `enc-${str("post_id")}-${str("actor_id")}` };
    case "partner_added":
      return { title: "You’re a partner", body: `${who} asked you to keep an eye on ${goal}`, to: lock, tag: `partner-${str("goal_id")}` };
    case "friend_daily":
      return { title: "New daily", body: `${who} shared their day`, ...daily, tag: `daily-${str("post_id")}` };
    case "daily_comment":
      return { title: "New comment", body: `${who}: ${str("body")}`.slice(0, 140), ...daily, tag: `dc-${str("post_id")}` };
    case "daily_reaction":
      return { title: "New reaction", body: `${who} reacted to your day`, ...daily, tag: `dr-${str("post_id")}` };
    case "friend_request":
      return { title: "Friend request", body: `${who} wants to join your circle`, ...requests, tag: `fr-${str("request_id")}` };
    case "friend_accepted":
      return { title: "Request accepted", body: `${who} is now in your circle`, to: str("actor_username") ? `/u/${str("actor_username")}` : "/circle", tag: `fa-${str("request_id")}` };
    case "team_invite":
      return { title: "Challenge invitation", body: `${who} invited you to ${group}`, to: "/circle", search: { tab: "challenges" }, tag: `ti-${str("invite_id")}` };
    case "team_member_joined":
      return { title: "New member", body: `${who} joined ${group}`, to: challenge, tag: `tj-${str("challenge_id")}-${str("actor_id")}` };
    case "team_member_completed": // older name for a member's first receipt; it never meant they finished
    case "team_seal_added":
      return { title: "New group receipt", body: `${who} sealed something for ${group}`, to: challenge, tag: `ts-${str("post_id")}` };
    case "reminder":
      return { title: "Time for a check-in?", body: str("goal_title") ? `Nothing sealed for ${goal} today` : "Nothing sealed today. A small step counts.", to: str("goal_id") ? lock : "/create", tag: "reminder" };
    case "streak_warning":
      return { title: "Your streak ends tonight", body: `Seal something today to keep your ${str("streak")}-day streak`, to: "/create", tag: "streak-warning" };
    case "buddy_missed":
      return { title: "A quiet day", body: `${str("friend_username") ? `@${str("friend_username")}` : who} hasn’t sealed today. A kind word might help.`, to: "/circle", tag: `bm-${str("friend_id")}` };
    default:
      return { title: "LockedIn", body: str("title") || "Something new", to: "/notifications", tag: id };
  }
}

export const alertUrl = (a: Alert) => (a.search ? `${a.to}?${new URLSearchParams(a.search)}` : a.to);
