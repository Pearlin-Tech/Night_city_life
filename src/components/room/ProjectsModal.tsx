"use client";

import { useEffect, useRef } from "react";
import { VERIFIED_PROJECTS } from "@/data/site";

export function ProjectsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);

    // Light-dismiss fallback for browsers without native dialog closedby="any" (e.g., Safari)
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
    };

    const supportsClosedBy = "closedBy" in HTMLDialogElement.prototype;
    if (!supportsClosedBy) {
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      }
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="projects-modal-title"
      className="studio-dialog"
    >
      <div className="studio-dialog__header">
        <div>
          <p className="studio-dialog__kicker">Workstation · Projects</p>
          <h1 id="projects-modal-title" className="studio-dialog__title">
            Selected Projects by Pearlin Dadhania
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          autoFocus
          className="studio-dialog__close"
          aria-label="Close projects panel"
        >
          Close
        </button>
      </div>

      <p className="studio-dialog__lead">
        Role ownership and public links reflect Pearlin’s verified project
        documentation. Repository links open in a new tab.
      </p>

      <ul className="studio-projects-list">
        {VERIFIED_PROJECTS.map((project) => (
          <li key={project.slug} className="studio-project-card">
            <div className="studio-project-card__head">
              <h2 className="studio-project-card__title">{project.title}</h2>
              <span className="studio-project-card__role">{project.role}</span>
            </div>
            <p className="studio-project-card__summary">{project.summary}</p>
            <p className="studio-project-card__status">{project.statusNote}</p>
            {(project.demoUrl || project.repoUrl) && (
              <div className="studio-project-card__links">
                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-link"
                  >
                    Live Demo
                  </a>
                )}
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-link"
                  >
                    GitHub Repository
                  </a>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </dialog>
  );
}
