import { createSignal, createResource, For, Show } from 'solid-js';
import { apiClient, type Content, type PaginatedResponse } from '../../lib/api';
import { Button, Input, Card, Checkbox } from '../../ui';
import { searchIcon, closeIcon, checkIcon } from '../../lib/icons';

interface RelationshipPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (content: Content) => void;
  contentType?: string;
  multiple?: boolean;
}

export function RelationshipPickerModal(props: RelationshipPickerModalProps) {
  const { open, onClose, onSelect, contentType, multiple } = props;
  const [search, setSearch] = createSignal('');
  const [page, setPage] = createSignal(1);
  const [selectedIds, setSelectedIds] = createSignal<Set<string>>(new Set());

  const [contentData, { refetch }] = createResource(
    () => ({
      page: page(),
      limit: 20,
      type: contentType,
      search: search() || undefined,
      status: 'PUBLISHED',
      includeAuthor: true,
    }),
    async (params) => {
      return apiClient.getContent(params);
    }
  );

  const handleSearch = (e: Event) => {
    const value = (e.target as HTMLInputElement).value;
    setSearch(value);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (multiple) {
        if (next.has(id)) next.delete(id);
        else next.add(id);
      } else {
        if (next.has(id)) next.delete(id);
        else {
          next.clear();
          next.add(id);
        }
      }
      return next;
    });
  };

  const handleSelect = () => {
    const ids = Array.from(selectedIds());
    if (ids.length === 0) return;

    if (multiple) {
      ids.forEach((id) => {
        const item = contentData()?.data.find((c) => c.id === id);
        if (item) onSelect(item);
      });
    } else {
      const item = contentData()?.data.find((c) => c.id === ids[0]);
      if (item) onSelect(item);
    }
    onClose();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PUBLISHED': return <span class="badge badge-success">Publicado</span>;
      case 'DRAFT': return <span class="badge badge-secondary">Rascunho</span>;
      case 'TRASHED': return <span class="badge badge-destructive">Lixeira</span>;
      default: return <span class="badge badge-outline">{status}</span>;
    }
  };

  if (!open) return null;

  return (
    <div class="modal-overlay" onClick={onClose}>
      <div class="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <header class="modal-header">
          <h2>Selecionar conteúdo</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {closeIcon}
          </Button>
        </header>

        <div class="modal-body">
          <div class="relationship-picker">
            <div class="picker-toolbar">
              <div class="search-box">
                <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
                <input
                  type="search"
                  placeholder="Buscar por título..."
                  value={search()}
                  onInput={handleSearch}
                />
              </div>
              <div class="picker-stats">
                {contentData()?.total ?? 0} resultados
              </div>
            </div>

            <table class="picker-table">
              <thead>
                <tr>
                  <th scope="col" style={{ width: '40px' }}>
                    {(() => {
                      const data = contentData();
                      const items: Content[] = data?.data || [];
                      return (
                        <Checkbox
                          name="select-all"
                          checked={items.length > 0 && selectedIds().size === items.length}
                          indeterminate={selectedIds().size > 0 && selectedIds().size < items.length}
                          onChange={() => {
                            if (selectedIds().size === items.length) {
                              setSelectedIds(new Set<string>());
                            } else {
                              setSelectedIds(new Set<string>(items.map((item) => item.id)));
                            }
                          }}
                        />
                      );
                    })()}
                  </th>
                  <th scope="col">Título</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Status</th>
                  <th scope="col">Autor</th>
                  <th scope="col">Data</th>
                </tr>
              </thead>
              <tbody>
                <For each={contentData()?.data || []}>
                  {(item: Content) => (
                    <tr>
                      <td>
                        <Checkbox
                          name={item.id}
                          checked={selectedIds().has(item.id)}
                          onChange={() => toggleSelection(item.id)}
                        />
                      </td>
                      <td class="picker-title">
                        <span>{item.title || '(sem título)'}</span>
                        <span class="picker-slug">/{item.slug}</span>
                      </td>
                      <td>{item.type}</td>
                      <td>{getStatusBadge(item.status)}</td>
                      <td>{item.author?.name || '—'}</td>
                      <td>{item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('pt-BR') : '—'}</td>
                    </tr>
                  )}
                </For>
                <Show when={!contentData.loading && (!contentData()?.data || contentData()?.data.length === 0)}>
                  <tr>
                    <td colSpan={6} class="empty-state">Nenhum conteúdo encontrado</td>
                  </tr>
                </Show>
              </tbody>
            </table>

            {(() => {
              const data = contentData();
              const total = data?.total ?? 0;
              return total > 20 ? (
                <nav class="pagination" aria-label="Paginação">
                  <Button variant="secondary" size="sm" disabled={page() <= 1} onClick={() => handlePageChange(page() - 1)}>
                    Anterior
                  </Button>
                  <span class="pagination-info">Página {page()} de {Math.ceil(total / 20)}</span>
                  <Button variant="secondary" size="sm" disabled={page() >= Math.ceil(total / 20)} onClick={() => handlePageChange(page() + 1)}>
                    Próxima
                  </Button>
                </nav>
              ) : null;
            })()}
          </div>
        </div>

        <footer class="modal-footer">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={handleSelect} disabled={selectedIds().size === 0}>
            {selectedIds().size > 1 ? `Selecionar ${selectedIds().size}` : 'Selecionar'}
          </Button>
        </footer>
      </div>
    </div>
  );
}