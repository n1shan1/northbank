import type { Person } from "./types";

export const team: Person[] = [
  { slug: "ines-halvorsen", name: "Ines Halvorsen", role: "Owner, does the home surveys", photo: "person-ines", bio: "Ines measures your house and signs every quote. The first question is always which room you avoid in January.", order: 1 },
  { slug: "marcus-bell", name: "Marcus Bell", role: "Heating technician", photo: "person-marcus", bio: "Marcus takes the night calls from Weir Hill, and keeps a shelf of parts for furnaces older than the van.", order: 2 },
  { slug: "dot-okafor", name: "Dot Okafor", role: "Ducts and attics", photo: "person-dot", bio: "Dot finds leaks with a fan, a stick of smoke and a lot of patience, and has been in most of the attics in the valley.", order: 3 },
  { slug: "sam-ruiz", name: "Sam Ruiz", role: "Answers the phone", photo: "person-sam", bio: "Sam knows which van is where. If you call at 2 am, it is Sam or Ines who picks up.", order: 4 },
];
