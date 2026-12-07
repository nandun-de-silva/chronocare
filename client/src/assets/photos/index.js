// CC-132: the site's photos, made for ChronoCare (they show no real patients, doctors or
// clinics) and saved as small WebP files. Doctors in the directory keep their initials avatars:
// a stock face is never shown as if it were a real doctor.
// `alt` is empty where the photo is decoration next to text that says the same thing.
import bookingAtHome from './booking-at-home.webp';
import cardiology from './cardiology.webp';
import dermatology from './dermatology.webp';
import doctorTeam from './doctor-team.webp';
import generalMedicine from './general-medicine.webp';
import hero from './hero.webp';
import orthopaedics from './orthopaedics.webp';
import reception from './reception.webp';
import waitingArea from './waiting-area.webp';

export const PHOTOS = {
  hero: { src: hero, alt: 'A doctor talking with a smiling patient in a bright consultation room' },
  reception: { src: reception, alt: 'A receptionist greeting a patient at the clinic desk' },
  waitingArea: { src: waitingArea, alt: 'A calm, bright clinic waiting area with plants' },
  doctorTeam: { src: doctorTeam, alt: 'A team of doctors walking along a clinic corridor' },
  bookingAtHome: { src: bookingAtHome, alt: 'A woman at home booking an appointment on her phone' },
  generalMedicine: { src: generalMedicine, alt: 'A doctor checking a patient’s blood pressure' },
  cardiology: { src: cardiology, alt: 'A doctor explaining a heart check to a couple' },
  dermatology: { src: dermatology, alt: 'A doctor examining a patient’s skin under a lamp' },
  orthopaedics: { src: orthopaedics, alt: 'A doctor examining a patient’s knee' },
};

// The photo for a specialisation, by its name (the seed's five names); none for others.
const BY_SPECIALISATION = {
  'general medicine': PHOTOS.generalMedicine,
  cardiology: PHOTOS.cardiology,
  dermatology: PHOTOS.dermatology,
  orthopaedics: PHOTOS.orthopaedics,
  paediatrics: PHOTOS.waitingArea,
};

export const photoForSpecialisation = (name = '') =>
  BY_SPECIALISATION[name.trim().toLowerCase()] ?? PHOTOS.generalMedicine;
