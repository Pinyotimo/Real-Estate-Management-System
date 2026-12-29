import { Link } from "react-router-dom";
import { Compass, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import OasisLogo from "@/components/brand/OasisLogo";

const NotFoundPage = () => (
  <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background p-6 text-center">
    <OasisLogo />
    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
      <Compass className="h-7 w-7" />
    </span>
    <div>
      <h1 className="font-display text-3xl font-normal text-foreground">We couldn't find that page</h1>
      <p className="mt-1 text-sm text-muted-foreground">The link may be old, or the listing may have been removed.</p>
    </div>
    <Button asChild className="gap-2">
      <Link to="/">
        <Search className="h-4 w-4" /> Browse homes
      </Link>
    </Button>
  </main>
);

export default NotFoundPage;
