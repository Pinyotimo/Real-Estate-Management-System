import { Link } from "react-router-dom";
import { BadgeCheck, Ban, CalendarCheck, Flag, Lock, Phone, ReceiptText, ShieldCheck, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageIntro } from "@/components/oasis/primitives";

const TIPS = [
  { icon: CalendarCheck, title: "View before you pay", body: "Never pay a deposit, booking fee or \"viewing fee\" for a home you haven't seen in person. Book the viewing in Oasis." },
  { icon: BadgeCheck, title: "Look for the Verified badge", body: "Oasis checks every landlord and agent before they can list. Agents must give their EARB practising number." },
  { icon: Wallet, title: "Pay only to the details in Oasis", body: "Your Rent tab shows the verified Paybill, Till or bank for your home. A change of payment details is checked by Oasis before it shows." },
  { icon: Ban, title: "Ignore payment changes by phone or WhatsApp", body: "If someone says the Paybill has changed, don't pay. Check your Rent tab and report it." },
  { icon: ReceiptText, title: "Record every payment", body: "Enter your M-Pesa code in Oasis so your balance and receipts are always up to date." },
  { icon: Lock, title: "Keep your PIN to yourself", body: "Oasis never asks for your M-Pesa PIN, bank PIN or password, by phone, SMS or in the app." },
  { icon: Flag, title: "Report anything odd", body: "Use Report listing on any home. Admins can hide a listing while they check it." },
  { icon: Phone, title: "Meet at the property", body: "Go to viewings in daylight where you can, take someone with you, and meet at the home itself." },
];

const SafetyPage = () => (
  <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
    <PageIntro icon={ShieldCheck} title="Renting safely with Oasis" description="Rental scams in Kenya usually ask for money before a viewing, or change where rent is paid. Here's how Oasis helps, and what to watch for." />
    <div className="grid gap-4 sm:grid-cols-2">
      {TIPS.map((t) => (
        <Card key={t.title} className="flex-row gap-3 rounded-2xl p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <t.icon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold text-foreground">{t.title}</h2>
            <p className="text-sm text-muted-foreground">{t.body}</p>
          </div>
        </Card>
      ))}
    </div>
    <Card className="flex-col items-start gap-3 rounded-2xl bg-primary/5 p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-foreground">If you've already lost money, report it to the National Police Service and to your mobile money provider straight away.</p>
      <Button asChild>
        <Link to="/">Browse verified homes</Link>
      </Button>
    </Card>
  </div>
);

export default SafetyPage;
