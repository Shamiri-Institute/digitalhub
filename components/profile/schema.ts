import { ImplementerRole } from "#/db/enums";
import { isValidPhoneNumber } from "libphonenumber-js";
import { z } from "zod";
import { GENDER_OPTIONS } from "#/lib/constants";
import { stringValidation } from "#/lib/utils";

const mpesaFieldsSchema = z.object({
  mpesaNumber: z
    .string()
    .min(1, "Please enter your M-pesa number")
    .refine((val) => !val || isValidPhoneNumber(val, "KE"), "Invalid Kenyan phone number"),
  mpesaName: stringValidation("Please enter your M-pesa name"),
});

export const ProfileSchema = z
  .object({
    name: stringValidation("Name is required"),
    email: z.email("Invalid email address"),
    idNumber: stringValidation("Please enter your ID number"),
    cellNumber: z
      .string()
      .min(1, "Please enter your phone number")
      .refine((val) => !val || isValidPhoneNumber(val, "KE"), "Invalid Kenyan phone number"),
    mpesaNumber: z.string().optional(),
    mpesaName: z.string().optional(),
    dateOfBirth: z.date().optional(),
    gender: z.enum(GENDER_OPTIONS),
    county: stringValidation("County is required"),
    subCounty: stringValidation("Sub-county is required"),
    role: z.enum(ImplementerRole),
  })
  .superRefine((data, ctx) => {
    if (data.role === ImplementerRole.FELLOW) {
      const mpesaResult = mpesaFieldsSchema.safeParse(data);
      if (!mpesaResult.success) {
        mpesaResult.error.issues.forEach((issue) => {
          ctx.addIssue({
            code: "custom",
            message: issue.message,
            path: issue.path,
          });
        });
      }
    }
  });
