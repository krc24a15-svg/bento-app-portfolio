import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

function getTodayInJapan(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default function MenuPage() {
  const today = getTodayInJapan();

  redirect(`/menu/${today}`);
}
