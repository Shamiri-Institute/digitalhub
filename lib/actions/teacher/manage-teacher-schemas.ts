import { isValidPhoneNumber } from "libphonenumber-js";
import { z } from "zod";

import { loginEmail } from "#/lib/actions/admin/access-schemas";
import { stringValidation } from "#/lib/utils";

export const TeacherDetailsSchema = z.object({
  teacherName: stringValidation("Please enter the teacher's name").max(255, {
    error: "The name is too long",
  }),
  teacherEmail: loginEmail,
  cellNumber: z
    .string()
    .trim()
    .refine((value) => isValidPhoneNumber(value, "KE"), {
      error: "Please enter a valid Kenyan phone number",
    }),
  title: stringValidation("Please enter the teacher's title").max(255, {
    error: "The title is too long",
  }),
});
