import type { Metadata } from "next";
import ListBusinessClient from "./ListBusinessClient";

export const metadata: Metadata = {
  title: "Request Business Listing",
  description: "Add your business to Pakistan's premier business directory.",
};

export default function ListBusinessPage() {
  return <ListBusinessClient />;
}
