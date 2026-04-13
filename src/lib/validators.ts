import { z } from "zod";

import { SUPPORTED_LANGUAGES } from "./constants";

const languageSchema = z.enum(SUPPORTED_LANGUAGES);

export const signupSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  handle: z
    .string()
    .min(3)
    .max(24)
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Handle can contain letters, numbers and underscore only",
    ),
  collegeName: z.string().min(2).max(120),
});

export const runCodeSchema = z.object({
  language: languageSchema,
  sourceCode: z.string().min(1).max(50000),
});

export const customRunSchema = z.object({
  language: languageSchema,
  sourceCode: z.string().min(1).max(50000),
  stdin: z.string().max(100000),
});

export const submitCodeSchema = z.object({
  language: languageSchema,
  sourceCode: z.string().min(1).max(50000),
  contestId: z.string().cuid().optional(),
});

export const discussionSchema = z.object({
  content: z.string().min(3).max(3000),
  parentId: z.string().cuid().optional(),
});

export const contestParticipationSchema = z.object({
  mode: z.enum(["LIVE", "VIRTUAL"]),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type RunCodeInput = z.infer<typeof runCodeSchema>;
export type CustomRunInput = z.infer<typeof customRunSchema>;
export type SubmitCodeInput = z.infer<typeof submitCodeSchema>;
export type DiscussionInput = z.infer<typeof discussionSchema>;
export type ContestParticipationInput = z.infer<
  typeof contestParticipationSchema
>;
