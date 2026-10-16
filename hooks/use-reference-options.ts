import { collection, onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { db } from '../firebaseConfig';

interface ReferenceDoc {
  name?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export function useReferenceOptions(collectionName: string, fallback: string[]) {
  const [options, setOptions] = useState(fallback);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setIsLoading(true);

    const ref = collection(db, collectionName);
    const unsubscribe = onSnapshot(
      ref,
      (snapshot) => {
        const seen = new Set<string>();
        const remoteOptions = snapshot.docs
          .map((doc) => doc.data() as ReferenceDoc)
          .filter((item) => item.isActive !== false && item.name)
          .sort((a, b) => {
            const orderDiff = (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999);
            return orderDiff || String(a.name).localeCompare(String(b.name), 'ru');
          })
          .map((item) => String(item.name).trim())
          .filter((name) => {
            if (!name || seen.has(name)) return false;
            seen.add(name);
            return true;
          });

        setOptions(remoteOptions.length > 0 ? remoteOptions : fallback);
        setIsLoading(false);
      },
      (error) => {
        console.warn(`Could not load ${collectionName} references`, error);
        setOptions(fallback);
        setIsLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [collectionName, fallback]);

  return { options, isLoading };
}
