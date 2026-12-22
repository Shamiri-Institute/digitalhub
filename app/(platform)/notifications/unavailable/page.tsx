import { notFound } from "next/navigation";

// Where a notification whose subject is gone, or no longer open to the user, lands. The 404 keeps
// the shell and says what happened, where a bare 404 from the route handler showed a browser page.
export default function NotificationUnavailable() {
  notFound();
}
