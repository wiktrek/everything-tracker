// @refresh reload
import { mount, StartClient } from "@solidjs/start/client";
import "./styles.css";

mount(() => <StartClient />, document.getElementById("app")!);

export default function EntryClient() {
  return null;
}
