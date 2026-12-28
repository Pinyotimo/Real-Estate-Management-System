import { Link } from "react-router-dom";
import { Heart, Search, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useFavourites } from "@/context/FavouritesContext";
import { Button } from "@/components/ui/button";
import { EmptyState, PageIntro } from "@/components/oasis/primitives";
import PropertyCard from "@/components/PropertyList/PropertyCard";

const SavedHomesPage = () => {
  const { user } = useAuth();
  const { favourites, clearFavourites } = useFavourites();

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageIntro
        icon={Heart}
        title="Saved homes"
        description={
          user
            ? "Saved to your account, so they follow you on any phone or laptop."
            : "Saved on this device. Sign in to keep them on your account."
        }
        actions={
          favourites.length > 0 && (
            <Button variant="outline" className="gap-2 text-destructive" onClick={clearFavourites}>
              <Trash2 className="h-4 w-4" /> Clear all
            </Button>
          )
        }
      />
      {favourites.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favourites.map((p) => (
            <PropertyCard key={p._id || p.id} property={p} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Heart}
          title="No saved homes yet"
          body="Tap the heart on any home to keep it here and compare later."
          action={
            <Button asChild className="gap-2">
              <Link to="/">
                <Search className="h-4 w-4" /> Browse homes
              </Link>
            </Button>
          }
        />
      )}
    </div>
  );
};

export default SavedHomesPage;
