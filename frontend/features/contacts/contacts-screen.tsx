"use client";

import { useEffect, useState } from "react";
import { AsyncStatus } from "@/components/async-status";
import { Button } from "@/components/ui";
import {
  createContact,
  deleteContact,
  getContacts,
  updateContact,
} from "@/lib/api/resources";
import { ApiClientError } from "@/lib/api/client";
import type { TrustedContact } from "@/lib/api/types";

type FormState = {
  display_name: string;
  relationship_label: string;
  is_active: boolean;
  emergency_notifications_enabled: boolean;
};

const emptyForm: FormState = {
  display_name: "",
  relationship_label: "",
  is_active: true,
  emergency_notifications_enabled: true,
};

export function ContactsScreen() {
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [maxActive, setMaxActive] = useState(3);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const data = await getContacts();
      setContacts(data.contacts);
      setMaxActive(data.max_active_contacts);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not load trusted contacts.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const activeCount = contacts.filter((contact) => contact.is_active).length;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (editingId) {
        await updateContact(editingId, form);
      } else {
        await createContact(form);
      }
      setForm(emptyForm);
      setEditingId(null);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Contact save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(contact: TrustedContact) {
    setBusy(true);
    setError(null);
    try {
      await updateContact(contact.id, { is_active: !contact.is_active });
      await refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not update contact.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleNotifications(contact: TrustedContact) {
    setBusy(true);
    setError(null);
    try {
      await updateContact(contact.id, {
        emergency_notifications_enabled: !contact.emergency_notifications_enabled,
      });
      await refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not update preference.");
    } finally {
      setBusy(false);
    }
  }

  async function removeContact(contact: TrustedContact) {
    setBusy(true);
    setError(null);
    try {
      await deleteContact(contact.id);
      if (editingId === contact.id) {
        setEditingId(null);
        setForm(emptyForm);
      }
      await refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not delete contact.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-forest">
          Trusted contacts
        </h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          Synthetic labels only — display name and relationship. No phone numbers
          are collected. Simulated emergency notices use these labels after you
          explicitly confirm a report.
        </p>
        <p className="mt-2 text-sm text-forest/80">
          Active contacts: {activeCount} / {maxActive}
        </p>
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-4 rounded-3xl border border-sand bg-cream p-5"
      >
        <h2 className="font-display text-lg font-semibold text-forest">
          {editingId ? "Edit contact" : "Add contact"}
        </h2>
        <label className="block text-sm font-medium text-ink">
          Display name
          <input
            required
            maxLength={80}
            value={form.display_name}
            onChange={(event) =>
              setForm((current) => ({ ...current, display_name: event.target.value }))
            }
            className="mt-1 min-h-11 w-full rounded-full border border-forest/20 bg-white px-4 text-sm"
            placeholder="Demo contact C"
          />
        </label>
        <label className="block text-sm font-medium text-ink">
          Relationship
          <input
            required
            maxLength={80}
            value={form.relationship_label}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                relationship_label: event.target.value,
              }))
            }
            className="mt-1 min-h-11 w-full rounded-full border border-forest/20 bg-white px-4 text-sm"
            placeholder="Sister"
          />
        </label>
        <label className="flex items-center gap-3 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(event) =>
              setForm((current) => ({ ...current, is_active: event.target.checked }))
            }
          />
          Active (counts toward the three-contact limit)
        </label>
        <label className="flex items-center gap-3 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.emergency_notifications_enabled}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                emergency_notifications_enabled: event.target.checked,
              }))
            }
          />
          Include in simulated emergency notices
        </label>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="primary" disabled={busy}>
            {editingId ? "Save changes" : "Add contact"}
          </Button>
          {editingId ? (
            <Button
              type="button"
              variant="quiet"
              disabled={busy}
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
            >
              Cancel edit
            </Button>
          ) : null}
        </div>
      </form>

      {loading ? <AsyncStatus message="Loading trusted contacts…" /> : null}
      {error ? <AsyncStatus tone="error" message={error} /> : null}

      {!loading && contacts.length === 0 ? (
        <AsyncStatus message="No synthetic trusted contacts yet. Add up to three active labels." />
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2">
        {contacts.map((contact) => (
          <li
            key={contact.id}
            className="space-y-3 rounded-3xl border border-sand bg-white p-5"
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-forest">
                {contact.display_name}
              </h2>
              <p className="mt-1 text-sm text-ink">
                Relationship: {contact.relationship_label}
              </p>
              <p className="mt-2 text-xs text-forest/70">
                Synthetic demonstration label — not a verified phone contact
              </p>
            </div>
            <p className="text-sm text-ink">
              {contact.is_active ? "Active" : "Inactive"} ·{" "}
              {contact.emergency_notifications_enabled
                ? "Simulated notices on"
                : "Simulated notices off"}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="quiet"
                disabled={busy}
                onClick={() => {
                  setEditingId(contact.id);
                  setForm({
                    display_name: contact.display_name,
                    relationship_label: contact.relationship_label,
                    is_active: contact.is_active,
                    emergency_notifications_enabled:
                      contact.emergency_notifications_enabled,
                  });
                }}
              >
                Edit
              </Button>
              <Button
                type="button"
                variant="quiet"
                disabled={busy}
                onClick={() => void toggleActive(contact)}
              >
                {contact.is_active ? "Deactivate" : "Activate"}
              </Button>
              <Button
                type="button"
                variant="quiet"
                disabled={busy}
                onClick={() => void toggleNotifications(contact)}
              >
                {contact.emergency_notifications_enabled
                  ? "Disable notices"
                  : "Enable notices"}
              </Button>
              <Button
                type="button"
                variant="quiet"
                disabled={busy}
                onClick={() => void removeContact(contact)}
              >
                Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
