import type { Metadata } from "next";
import { Settings } from "@/components/desk/Settings";
import css from "../try/try.module.css";

export const metadata: Metadata = {
  title: "Settings",
  description: "Family word, trusted numbers, text size and everything this site keeps in your browser.",
};

export default function Page() {
  return (
    <div className={`wrap ${css.page}`}>
      <h1 className={css.title}>Settings</h1>
      <Settings />
    </div>
  );
}
