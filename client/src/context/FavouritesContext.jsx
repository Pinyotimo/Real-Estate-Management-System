import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import API from "../api";
import { AuthContext } from "./AuthContext";

const FavouritesContext = createContext();
const STORAGE_KEY = "favourite_properties";

const readLocal = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const idOf = (item) => item?._id || item?.id;

/**
 * Saved homes. Guests keep them in this browser; once signed in they are
 * stored on the account (and anything saved as a guest is merged in), so the
 * list follows the person across phone and laptop.
 */
export const FavouritesProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [favourites, setFavourites] = useState(readLocal);
  const syncedFor = useRef(null);

  // Keep the browser copy for guests.
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favourites));
    } catch {
      /* storage blocked */
    }
  }, [favourites, user]);

  // On sign-in, merge guest favourites into the account and load the account list.
  useEffect(() => {
    if (!user?._id || syncedFor.current === user._id) return;
    syncedFor.current = user._id;
    const guestIds = readLocal().map(idOf).filter(Boolean);
    const request = guestIds.length
      ? API.put("/users/me/saved", { ids: guestIds })
      : API.get("/users/me/saved");
    request
      .then(({ data }) => {
        setFavourites(data.data || []);
        if (guestIds.length) localStorage.removeItem(STORAGE_KEY);
      })
      .catch(() => {
        /* keep whatever we have */
      });
  }, [user?._id]);

  useEffect(() => {
    if (!user) syncedFor.current = null;
  }, [user]);

  const isFavourite = useCallback(
    (propertyId) => favourites.some((item) => idOf(item) === propertyId),
    [favourites]
  );

  const toggleFavourite = useCallback(
    (property) => {
      const id = idOf(property);
      const saved = favourites.some((item) => idOf(item) === id);
      setFavourites((prev) => (saved ? prev.filter((item) => idOf(item) !== id) : [...prev, property]));
      if (user) {
        const call = saved ? API.delete(`/users/me/saved/${id}`) : API.post(`/users/me/saved/${id}`);
        call.catch(() => {
          // roll back if the server refused
          setFavourites((prev) => (saved ? [...prev, property] : prev.filter((item) => idOf(item) !== id)));
        });
      }
      return !saved;
    },
    [favourites, user]
  );

  const removeFavourite = useCallback(
    (propertyId) => {
      setFavourites((prev) => prev.filter((item) => idOf(item) !== propertyId));
      if (user) API.delete(`/users/me/saved/${propertyId}`).catch(() => {});
    },
    [user]
  );

  const clearFavourites = useCallback(() => {
    if (user) favourites.forEach((f) => API.delete(`/users/me/saved/${idOf(f)}`).catch(() => {}));
    setFavourites([]);
  }, [favourites, user]);

  return (
    <FavouritesContext.Provider
      value={{ favourites, isFavourite, toggleFavourite, removeFavourite, clearFavourites, count: favourites.length }}
    >
      {children}
    </FavouritesContext.Provider>
  );
};

FavouritesProvider.propTypes = { children: PropTypes.node.isRequired };

// eslint-disable-next-line react-refresh/only-export-components
export const useFavourites = () => {
  const context = useContext(FavouritesContext);
  if (!context) throw new Error("useFavourites must be used within a FavouritesProvider");
  return context;
};
