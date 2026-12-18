"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Award,
  BriefcaseBusiness,
  CalendarDays,
  ExternalLink,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { API_BASE_URL } from "@/lib/api";

type Certificate = {
  id: number;
  title: string;
  issuer: string;
  issue_date: string;
  credential_id: string | null;
  credential_url: string | null;
  description: string | null;
  certificate_file_url: string | null;
  certificate_file_type: string | null;
  certificate_file_name: string | null;
  is_published: boolean;
  display_order: number;
};

type Internship = {
  id: number;
  organization: string;
  role: string;
  start_date: string;
  end_date: string | null;
  location: string | null;
  description: string;
  technologies: string[];
  supporting_file_url: string | null;
  supporting_file_type: string | null;
  supporting_file_name: string | null;
  is_published: boolean;
  display_order: number;
};

function formatDate(value: string) {
  if (!value) return "";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Certificates() {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [internships, setInternships] = useState<Internship[]>([]);
  const [certificatesLoading, setCertificatesLoading] = useState(true);
  const [internshipsLoading, setInternshipsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadCertificates = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/certificates`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Unable to load certificates.");
        }

        const data: Certificate[] = await response.json();

        if (!cancelled) {
          setCertificates(
            data
              .filter((item) => item.is_published)
              .sort(
                (a, b) =>
                  a.display_order - b.display_order ||
                  b.issue_date.localeCompare(a.issue_date)
              )
          );
        }
      } catch {
        if (!cancelled) setCertificates([]);
      } finally {
        if (!cancelled) setCertificatesLoading(false);
      }
    };

    const loadInternships = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/internships`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Unable to load internships.");
        }

        const data: Internship[] = await response.json();

        if (!cancelled) {
          setInternships(
            data
              .filter((item) => item.is_published)
              .sort(
                (a, b) =>
                  a.display_order - b.display_order ||
                  b.start_date.localeCompare(a.start_date)
              )
          );
        }
      } catch {
        if (!cancelled) setInternships([]);
      } finally {
        if (!cancelled) setInternshipsLoading(false);
      }
    };

    loadCertificates();
    loadInternships();

    return () => {
      cancelled = true;
    };
  }, []);

  if (
    (certificatesLoading || internshipsLoading) &&
    certificates.length === 0 &&
    internships.length === 0
  ) {
    return null;
  }

  if (certificates.length === 0 && internships.length === 0) {
    return null;
  }

  return (
    <section className="certificates-section container" id="certificates">
      <div className="certificates-heading">
        <p className="section-eyebrow">LEARNING & ACHIEVEMENTS</p>
        <h2>
          Internships &{" "}
          <span className="gradient-text">Certifications.</span>
        </h2>
        <p className="certificates-intro">
          Practical industry experience, professional training and
          certifications that reflect my commitment to continuous learning
          and growth.
        </p>
      </div>

      {internships.length > 0 && (
        <div className="experience-subsection">
          <div className="experience-subsection-heading">
            <span className="experience-heading-icon">
              <BriefcaseBusiness size={19} />
            </span>
            <div>
              <p className="section-eyebrow">PROFESSIONAL JOURNEY</p>
              <h3>Internship Experience</h3>
            </div>
          </div>

          <div className="internships-grid">
            {internships.map((internship) => {
              const supportingFileUrl = internship.supporting_file_url
                ? `${API_BASE_URL}${internship.supporting_file_url}`
                : null;

              return (
                <article className="internship-card" key={internship.id}>
                  <div className="internship-card-top">
                    <span className="internship-icon">
                      <BriefcaseBusiness size={21} />
                    </span>
                    <span className="internship-badge">
                      Internship
                    </span>
                  </div>

                  <div className="internship-card-content">
                    <h4>{internship.role}</h4>
                    <p className="internship-organization">
                      {internship.organization}
                    </p>

                    {internship.location && (
                      <span className="internship-location">
                        <MapPin size={14} />
                        {internship.location}
                      </span>
                    )}

                    <p className="internship-description">
                      {internship.description}
                    </p>
                  </div>

                  <div className="internship-meta">
                    <span>
                      <CalendarDays size={15} />
                      {formatDate(internship.start_date)}
                      {" — "}
                      {internship.end_date
                        ? formatDate(internship.end_date)
                        : "Present"}
                    </span>
                  </div>

                  {internship.technologies?.length > 0 && (
                    <div className="internship-tags">
                      {internship.technologies.map((technology, index) => (
                        <span key={`${technology}-${index}`}>
                          {technology}
                        </span>
                      ))}
                    </div>
                  )}

                  {supportingFileUrl && (
                    <a
                      className="certificate-verify-link"
                      href={supportingFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Internship Document <ExternalLink size={15} />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {certificates.length > 0 && (
        <div className="certifications-subsection">
          <div className="experience-subsection-heading">
            <span className="experience-heading-icon">
              <Award size={19} />
            </span>
            <div>
              <p className="section-eyebrow">PROFESSIONAL CREDENTIALS</p>
              <h3>Certifications & Credentials</h3>
            </div>
          </div>

          <div className="certificates-grid">
            {certificates.map((certificate) => {
              const fileUrl = certificate.certificate_file_url
                ? `${API_BASE_URL}${certificate.certificate_file_url}`
                : null;

              const isImage =
                certificate.certificate_file_type?.startsWith("image/") ??
                false;

              const isPdf =
                certificate.certificate_file_type === "application/pdf";

              return (
                <article className="certificate-card" key={certificate.id}>
                  <div className="certificate-card-top">
                    <span className="certificate-icon">
                      <Award size={21} />
                    </span>
                    <span className="certificate-verified">
                      <ShieldCheck size={14} />
                      {certificate.credential_url
                        ? "Verified credential"
                        : "Certificate"}
                    </span>
                  </div>

                  <div className="certificate-card-content">
                    <h3>{certificate.title}</h3>
                    <p className="certificate-issuer">
                      {certificate.issuer}
                    </p>

                    {certificate.description && (
                      <p className="certificate-description">
                        {certificate.description}
                      </p>
                    )}
                  </div>

                  {fileUrl && isImage && (
                    <div className="certificate-file-preview">
                      <Image
                        src={fileUrl}
                        alt={`${certificate.title} certificate`}
                        width={900}
                        height={600}
                        unoptimized
                        className="certificate-preview-image"
                      />
                    </div>
                  )}

                  {fileUrl && isPdf && (
                    <div className="certificate-file-preview certificate-pdf-preview">
                      <iframe
                        src={fileUrl}
                        title={`${certificate.title} PDF preview`}
                        className="certificate-preview-pdf"
                      />
                    </div>
                  )}

                  <div className="certificate-card-meta">
                    <span>
                      <CalendarDays size={15} />
                      {formatDate(certificate.issue_date)}
                    </span>

                    {certificate.credential_id && (
                      <span className="certificate-credential-id">
                        ID: {certificate.credential_id}
                      </span>
                    )}
                  </div>

                  {fileUrl && (
                    <a
                      className="certificate-verify-link"
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Certificate <ExternalLink size={15} />
                    </a>
                  )}

                  {certificate.credential_url && (
                    <a
                      className="certificate-verify-link"
                      href={certificate.credential_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Verify Credential <ExternalLink size={15} />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
