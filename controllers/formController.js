const { randomUUID } = require("crypto");
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const Form = require("../models/Form");
const s3 = require("../config/s3Config");

/**
 * Validate a submission, store the resume in S3 and save the submission.
 * @param {Object} formData - Text fields of the form
 * @param {Buffer} resume - PDF content
 * @returns {Promise<Form>} The saved form
 */
const uploadForm = async (formData, resume) => {
  const key = `resumes/${Date.now()}-${randomUUID()}`;
  const form = new Form({
    fullName: formData.fullName,
    email: formData.email,
    phone: formData.phone,
    school: formData.school,
    currentYear: formData.currentYear,
    industryPreference: formData.industryPreference,
    linkedin: formData.linkedin,
    leetcode: formData.leetcode || "",
    github: formData.github || "",
    waitlistConsideration: formData.waitlistConsideration,
    resumeUrl: `https://${process.env.FILES_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`,
    ...(formData.message && { message: formData.message }),
  });

  // Validate first so that a rejected submission leaves no resume behind in S3.
  await form.validate();

  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.FILES_BUCKET_NAME,
      Key: key,
      Body: resume,
      ContentType: "application/pdf",
    })
  );

  return form.save();
};

module.exports = { uploadForm };
