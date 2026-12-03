import React, { useEffect, useState } from 'react';
import { api } from '../services/api';

interface SecureImageProps {
  imagePath: string;
  alt: string;
  className?: string;
}

export const SecureImage: React.FC<SecureImageProps> = ({ imagePath, alt, className = '' }) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setError(false);

    api
      .fetchProtectedImageUrl(imagePath)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setObjectUrl(url);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [imagePath]);

  if (error) {
    return (
      <div
        className={`bg-[var(--mw-bg-surface)] flex items-center justify-center text-xs text-[#84819B] ${className}`}
      >
        Image unavailable
      </div>
    );
  }

  if (!objectUrl) {
    return <div className={`bg-[var(--mw-bg-surface)] animate-pulse ${className}`} />;
  }

  return <img src={objectUrl} alt={alt} className={className} />;
};
