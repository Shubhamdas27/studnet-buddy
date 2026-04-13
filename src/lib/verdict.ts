import type { Verdict } from "@prisma/client";

export function mapJudge0StatusToVerdict(statusId: number): Verdict {
  switch (statusId) {
    case 1:
    case 2:
      return "PENDING";
    case 3:
      return "AC";
    case 4:
      return "WA";
    case 5:
      return "TLE";
    case 6:
      return "CE";
    case 7:
    case 8:
    case 9:
    case 10:
    case 11:
    case 12:
      return "RE";
    case 13:
    case 14:
      return "MLE";
    default:
      return "RE";
  }
}
