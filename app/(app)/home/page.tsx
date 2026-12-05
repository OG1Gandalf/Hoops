import type { Metadata } from "next";
import { Suspense } from "react";
import { MyDaySkeleton, MyDayView } from "@/components/home/my-day-view";
import { SetupError } from "@/lib/queries/errors";
import { getMyDayData, type MyDayData } from "@/lib/queries/my-day";

export const metadata: Metadata = { title: "My Day" };

export default function HomePage() {
  return (
    <Suspense fallback={<MyDaySkeleton />}>
      <MyDayLoader />
    </Suspense>
  );
}

async function MyDayLoader() {
  let data: MyDayData;
  try {
    data = await getMyDayData();
  } catch (error) {
    // The shell layout already shows the friendly setup screen for these.
    if (error instanceof SetupError) return null;
    throw error;
  }
  return <MyDayView data={data} />;
}
