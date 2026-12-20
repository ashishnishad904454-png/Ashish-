import { useState } from 'react';
import { MessageSquare, Phone, Plus, Search, Trash2, X } from 'lucide-react';
import type { Contact } from '../types/phone';

interface ContactsViewProps {
  contacts: Contact[];
  onAddContact: (contact: Omit<Contact, 'id'>) => void;
  onDeleteContact: (id: string) => void;
  onRunCommand: (command: string) => void;
}

export function ContactsView({
  contacts,
  onAddContact,
  onDeleteContact,
  onRunCommand,
}: ContactsViewProps) {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('Friend');
  const [aliases, setAliases] = useState('');
  const [error, setError] = useState('');

  const filtered = contacts.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.relationship.toLowerCase().includes(q) ||
      c.aliases.some((a) => a.toLowerCase().includes(q))
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError('Enter both a name and phone number.');
      return;
    }
    onAddContact({
      name: name.trim(),
      phone: phone.trim(),
      relationship: relationship.trim() || 'Contact',
      aliases: aliases
        .split(',')
        .map((a) => a.trim().toLowerCase())
        .filter(Boolean),
    });
    setName('');
    setPhone('');
    setRelationship('Friend');
    setAliases('');
    setError('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">Contacts</h1>
          <p className="text-sm text-[#4B5563]">
            Add voice aliases so you can say "Call my coach" or "Text boss I'm arriving soon".
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[42px] px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : 'Add contact'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#111827]">New voice contact</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="contact-name" className="block text-xs font-medium text-[#374151]">
                Full name
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Coach Sam"
                className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contact-phone" className="block text-xs font-medium text-[#374151]">
                Phone number
              </label>
              <input
                id="contact-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 0199"
                className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contact-rel" className="block text-xs font-medium text-[#374151]">
                Group
              </label>
              <input
                id="contact-rel"
                type="text"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="Family, Work, Friend"
                className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="contact-aliases" className="block text-xs font-medium text-[#374151]">
                Voice aliases (comma separated)
              </label>
              <input
                id="contact-aliases"
                type="text"
                value={aliases}
                onChange={(e) => setAliases(e.target.value)}
                placeholder="coach, trainer"
                className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
          </div>

          {error && <p className="text-sm text-[#B91C1C]">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] px-4 rounded-lg border border-[#E5E7EB] text-sm font-medium text-[#374151] hover:bg-[#F6F7F9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-5 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-sm font-medium cursor-pointer"
            >
              Save contact
            </button>
          </div>
        </form>
      )}

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <label htmlFor="contact-search" className="sr-only">
          Search contacts
        </label>
        <input
          id="contact-search"
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search contacts or aliases"
          className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#D1D5DB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
        />
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-2xl divide-y divide-[#E5E7EB]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6B7280]">
            No contacts match "{search}".
          </div>
        ) : (
          filtered.map((contact) => {
            const initials = contact.name
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            return (
              <div
                key={contact.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#F1F5F9] text-[#111827] text-sm font-semibold flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111827] truncate">
                      {contact.name}
                    </div>
                    <div className="text-xs text-[#6B7280] font-mono tabular-nums truncate">
                      {contact.phone} · {contact.relationship}
                      {contact.aliases.length > 0 && ` · Aliases: ${contact.aliases.join(', ')}`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRunCommand(`Call ${contact.name}`)}
                    aria-label={`Call ${contact.name}`}
                    className="min-h-[38px] px-3 rounded-lg border border-[#E5E7EB] hover:bg-[#F6F7F9] text-xs font-medium text-[#111827] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#15803D]" />
                    Call
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunCommand(`Text ${contact.name} Hello`)}
                    aria-label={`Message ${contact.name}`}
                    className="min-h-[38px] px-3 rounded-lg border border-[#E5E7EB] hover:bg-[#F6F7F9] text-xs font-medium text-[#111827] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Text
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteContact(contact.id)}
                    aria-label={`Delete ${contact.name}`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#B91C1C] hover:bg-red-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
