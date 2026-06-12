import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

/** First word of address for area matching */
export function getAreaFromAddress(address) {
  if (!address || typeof address !== 'string') return '';
  return address.trim().split(/\s+/)[0].toLowerCase();
}

/** Haversine formula to compute distance in km between two sets of coordinates */
export function getHaversineDistance(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return Infinity;
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
}

/**
 * Auto-assign volunteer when a request is created.
 * 1. Calculate distance using GPS coordinates (Haversine formula).
 * 2. Available volunteers (no activeTaskId).
 * 3. Fallback to area matching and ratings if GPS coordinates are unavailable.
 */
export async function autoAssignVolunteer(requestId, memberAddress) {
  try {
    // 1. Get the request document to retrieve any stored coordinates
    const requestSnap = await getDoc(doc(db, 'requests', requestId));
    if (!requestSnap.exists()) return false;
    const requestData = requestSnap.data();

    let memberLat = requestData.latitude;
    let memberLon = requestData.longitude;

    // Fall back to member user profile if not in request
    if (memberLat == null || memberLon == null) {
      const memberSnap = await getDoc(doc(db, 'users', requestData.memberId));
      if (memberSnap.exists()) {
        memberLat = memberSnap.data().latitude;
        memberLon = memberSnap.data().longitude;
      }
    }

    console.log(`Auto-assign for request ${requestId}. Member location: Lat=${memberLat}, Lon=${memberLon}`);

    // 2. Fetch available volunteers
    const volunteersRef = collection(db, 'volunteers');
    const q = query(volunteersRef, where('isAvailable', '==', true));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      console.log('No available volunteers found in DB.');
      return false;
    }

    const docs = [];
    for (const d of snapshot.docs) {
      const data = d.data();
      if (data.activeTaskId) continue;
      
      let name = data.name;
      let lat = data.latitude;
      let lon = data.longitude;

      // Look up volunteer's coordinates in the 'users' collection if not present
      if (lat == null || lon == null || !name) {
        const userSnap = await getDoc(doc(db, 'users', d.id));
        if (userSnap.exists()) {
          const uData = userSnap.data();
          name = name || uData.name;
          lat = lat != null ? lat : uData.latitude;
          lon = lon != null ? lon : uData.longitude;
        }
      }

      docs.push({
        id: d.id,
        ...data,
        name: name || 'Volunteer',
        latitude: lat,
        longitude: lon,
      });
    }

    if (docs.length === 0) {
      console.log('All available volunteers are currently busy.');
      return false;
    }

    // Calculate distance for each volunteer
    const pool = docs.map((vol) => {
      const distance =
        memberLat != null && memberLon != null && vol.latitude != null && vol.longitude != null
          ? getHaversineDistance(memberLat, memberLon, vol.latitude, vol.longitude)
          : Infinity;
      return { ...vol, distance };
    });

    // Sort by:
    // 1. Distance (ascending)
    // 2. Rating (descending)
    // 3. Area name matching as tertiary fallback
    const areaWord = getAreaFromAddress(memberAddress);
    
    pool.sort((a, b) => {
      // If both have valid distance, sort by distance
      if (a.distance !== Infinity && b.distance !== Infinity) {
        if (Math.abs(a.distance - b.distance) > 0.001) {
          return a.distance - b.distance;
        }
      } else if (a.distance !== b.distance) {
        // Put the one with valid distance first
        return a.distance === Infinity ? 1 : -1;
      }

      // If distances are equal or both are Infinity, check area match
      if (areaWord) {
        const aMatch = a.area && (a.area.toLowerCase().includes(areaWord) || areaWord.includes(a.area.toLowerCase().split(/\s+/)[0]));
        const bMatch = b.area && (b.area.toLowerCase().includes(areaWord) || areaWord.includes(b.area.toLowerCase().split(/\s+/)[0]));
        if (aMatch && !bMatch) return -1;
        if (!aMatch && bMatch) return 1;
      }

      // Finally, sort by rating
      return (b.rating || 0) - (a.rating || 0);
    });

    const selected = pool[0];
    if (!selected) return false;

    console.log(`Assigned volunteer: ${selected.name} (${selected.id}) at distance: ${selected.distance} km`);

    await updateDoc(doc(db, 'requests', requestId), {
      assignedVolunteerId: selected.id,
      assignedVolunteerName: selected.name,
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'volunteers', selected.id), {
      activeTaskId: requestId,
    });

    return true;
  } catch (error) {
    console.error('Error in auto-assign:', error);
    return false;
  }
}
