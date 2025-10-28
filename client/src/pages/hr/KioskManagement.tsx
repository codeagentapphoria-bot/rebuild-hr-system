import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCcw, Copy, Trash, Monitor, Check, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Alert } from '../../components/ui/Alert';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ConfirmationModal } from '../../components/ui/ConfirmationModal';
import { api } from '../../services/api';
import type { Kiosk } from '../../types';

export const KioskManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Kiosk | null>(null);
  const [regenTarget, setRegenTarget] = useState<Kiosk | null>(null);
  const [copySuccessId, setCopySuccessId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['kiosks'],
    queryFn: async () => {
      const res = await api.kiosks.getAll();
      return res.data.data as Kiosk[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: { name: string; location?: string }) => {
      return api.kiosks.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kiosks'] });
      setName('');
      setLocation('');
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      return api.kiosks.update(id, { is_active });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kiosks'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.kiosks.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kiosks'] });
      setDeleteTarget(null);
    },
  });

  const regenerateMutation = useMutation({
    mutationFn: async (id: string) => api.kiosks.regenerateKey(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kiosks'] });
      setRegenTarget(null);
    },
  });

  const handleCreate = () => {
    if (!name.trim()) return;
    createMutation.mutate({ name: name.trim(), location: location.trim() || undefined });
  };

  const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && (window as any).isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      // fall through to legacy method
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.top = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch (e) {
      return false;
    }
  };

  const copyUrl = async (kiosk: Kiosk) => {
    const url = `${window.location.origin}/kiosk/attendance?kiosk_key=${kiosk.api_key}`;
    const ok = await copyToClipboard(url);
    if (!ok) {
      // As a last resort, show a prompt for manual copy
      try {
        window.prompt('Copy kiosk URL', url);
      } catch (e) {
        // ignore
      }
    }
    setCopySuccessId(kiosk.id);
    setTimeout(() => setCopySuccessId(null), 1500);
  };

  const kiosks = data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-textPrimary flex items-center gap-2">
          <Monitor className="h-6 w-6" /> Kiosk Management
        </h1>
      </div>

      {/* Create Kiosk */}
      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="text-lg font-semibold mb-3">Register New Kiosk</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="Kiosk Name"
            placeholder="e.g., Front Lobby Kiosk"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Location (optional)"
            placeholder="e.g., Ground Floor"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <div className="flex items-end">
            <Button onClick={handleCreate} isLoading={createMutation.isPending}>
              <Plus className="h-4 w-4 mr-2" /> Register Kiosk
            </Button>
          </div>
        </div>
        {createMutation.isError && (
          <div className="mt-3">
            <Alert variant="error" title="Failed to create kiosk">
              Please try again.
            </Alert>
          </div>
        )}
      </div>

      {/* Kiosks Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold">Registered Kiosks</h2>
        </div>
        {isLoading ? (
          <div className="p-6"><LoadingSpinner /></div>
        ) : isError ? (
          <div className="p-6">
            <Alert variant="error" title="Failed to load kiosks" />
          </div>
        ) : kiosks.length === 0 ? (
          <div className="p-6 text-textSecondary">No kiosks registered yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Key</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Active</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Seen</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {kiosks.map((kiosk) => (
                  <tr key={kiosk.id}>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-textPrimary">{kiosk.name}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-textSecondary">{kiosk.location || '-'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <code className="text-xs bg-gray-100 px-2 py-1 rounded select-all">{kiosk.api_key.slice(0, 6)}••••{kiosk.api_key.slice(-4)}</code>
                        <Button variant="outline" size="sm" onClick={() => copyUrl(kiosk)}>
                          <Copy className="h-4 w-4 mr-1" /> Copy URL
                        </Button>
                        {copySuccessId === kiosk.id && (
                          <span className="text-green-600 text-sm flex items-center gap-1"><Check className="h-4 w-4" /> Copied</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${kiosk.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}
                        onClick={() => toggleActiveMutation.mutate({ id: kiosk.id, is_active: !kiosk.is_active })}
                      >
                        {kiosk.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-textSecondary">
                      {kiosk.last_seen_at ? new Date(kiosk.last_seen_at).toLocaleString() : '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="flex items-center gap-2 justify-end">
                        <Button variant="outline" size="sm" onClick={() => setRegenTarget(kiosk)}>
                          <RefreshCcw className="h-4 w-4 mr-1" /> Regenerate
                        </Button>
                        <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => setDeleteTarget(kiosk)}>
                          <Trash className="h-4 w-4 mr-1" /> Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={!!deleteTarget}
        title="Delete Kiosk"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        confirmText="Delete"
      />

      <ConfirmationModal
        isOpen={!!regenTarget}
        title="Regenerate Kiosk Key"
        description={`Regenerate API key for "${regenTarget?.name}"? The previous key will stop working immediately.`}
        onClose={() => setRegenTarget(null)}
        onConfirm={() => regenTarget && regenerateMutation.mutate(regenTarget.id)}
        confirmText="Regenerate"
      />
    </div>
  );
};

export default KioskManagement;


