import { useLocation } from "wouter";
import { PageNav } from "@/components/PageNav";

export default function NotFound() {
  const [, navigate] = useLocation();

  return (
    <div style={{ minHeight: "100vh", background: "#f4f7f1", fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif" }}>
      <PageNav onBack={() => navigate("/")} />
      <div style={{ padding: "18vh 24px 0", textAlign: "center", color: "#2f4a3a" }}>
        <h1 style={{ margin: 0, fontSize: 34, fontWeight: 700 }}>This page isn't here</h1>
        <p style={{ margin: "14px 0 0", fontSize: 21 }}>Press Home to return to the front page.</p>
      </div>
    </div>
  );
}
