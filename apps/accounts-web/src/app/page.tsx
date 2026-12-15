import { redirect } from "next/navigation";

// No landing page: the account page decides whether to show itself or send you to sign in
export default function Home() {
  redirect("/me");
}
