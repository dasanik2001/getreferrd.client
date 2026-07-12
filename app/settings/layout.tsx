import { MobileGate } from "@/components/MobileGate";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <MobileGate>{children}</MobileGate>;
}
