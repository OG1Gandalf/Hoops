import type { Metadata } from "next";
import { Suspense } from "react";
import { MyDaySkeleton, MyDayView } from "@/components/home/my-day-view";
import { getMyDayData } from "@/lib/queries/my-day";

export const metadata: Metadata = { title: "My Day" };

export default function HomePage() {
  return (
    <Suspense fallback={<MyDaySkeleton />}>
      <MyDayLoader />
    </Suspense>
  );
}

async function MyDayLoader() {
  const data = await getMyDayData();
  return <MyDayView data={data} />;
}
