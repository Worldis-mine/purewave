const GEOAPIFY_KEY = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY?.trim() || '';

export async function reverseGeocode(lat, lon) {
  if (GEOAPIFY_KEY) {
    const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lon}&format=json&apiKey=${GEOAPIFY_KEY}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const first = data?.results?.[0];
      if (first) {
        return {
          line1:
            [first.housenumber, first.street || first.name, first.suburb]
              .filter(Boolean)
              .join(', ') || first.formatted || '',
          city: first.city || first.county || first.state_district || '',
          state: first.state || '',
          pincode: (first.postcode || '').replace(/\D/g, '').slice(0, 6),
          formatted: first.formatted || '',
          latitude: Number(lat),
          longitude: Number(lon),
          provider: 'geoapify',
        };
      }
    }
  }

  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=jsonv2&addressdetails=1`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'PureWaveApp/1.0 (https://purewave.in)',
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error('Could not resolve address for this location.');
  }
  const data = await res.json();
  const a = data?.address || {};
  return {
    line1:
      [a.house_number, a.road, a.neighbourhood || a.suburb]
        .filter(Boolean)
        .join(', ') || (data?.display_name || '').split(',').slice(0, 2).join(', '),
    city: a.city || a.town || a.village || a.county || a.state_district || '',
    state: a.state || '',
    pincode: (a.postcode || '').replace(/\D/g, '').slice(0, 6),
    formatted: data?.display_name || '',
    latitude: Number(lat),
    longitude: Number(lon),
    provider: 'nominatim',
  };
}

export async function searchAddressQuery(queryText) {
  const q = queryText.trim();
  if (!q) return [];

  if (GEOAPIFY_KEY) {
    const url = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(
      q
    )}&limit=5&filter=countrycode:in&format=json&apiKey=${GEOAPIFY_KEY}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      return (data?.results || []).map((r) => ({
        id: `${r.lat},${r.lon}`,
        label: r.formatted,
        latitude: Number(r.lat),
        longitude: Number(r.lon),
      }));
    }
  }

  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    q
  )}&format=jsonv2&limit=5&countrycodes=in`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'PureWaveApp/1.0 (https://purewave.in)',
      Accept: 'application/json',
    },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (Array.isArray(data) ? data : []).map((r) => ({
    id: `${r.place_id}`,
    label: r.display_name,
    latitude: Number(r.lat),
    longitude: Number(r.lon),
  }));
}
