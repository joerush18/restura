import dayjs from "dayjs";
export const getTimeOfDay = () => {
  const morningStart = dayjs()
    .set("hour", 6)
    .set("minute", 0)
    .set("second", 0)
    .set("millisecond", 0);
  const eveningStart = dayjs()
    .set("hour", 18)
    .set("minute", 0)
    .set("second", 0)
    .set("millisecond", 0);

  const currentTime = dayjs();
  if (currentTime.isAfter(morningStart) && currentTime.isBefore(eveningStart)) {
    return "Morning";
  } else if (currentTime.isAfter(eveningStart)) {
    return "Evening";
  } else {
    return "Night";
  }
};
``;

export const getToday = () => {
  const formattedDate = dayjs().format("MMM D, YYYY");
  return formattedDate;
};
