import { createSignal, createResource, For, Show } from 'solid-js';
import { apiClient, type Media, type PaginatedResponse } from '../../lib/api';
import { Button, Input, Card } from '../../ui';
import { searchIcon, closeIcon, uploadIcon, imageIcon, videoIcon, fileIcon } from '../../lib/icons';

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (media: Media) => void;
  multiple?: boolean;
}

export function MediaPickerModal(props: MediaPickerModalProps) {
  const { open, onClose, onSelect, multiple } = props;
  const [search, setSearch] = createSignal('');
  const [mimeType, setMimeType] = createSignal('');
  const [page, setPage] = createSignal(1);
  const [uploading, setUploading] = createSignal(false);

  const [mediaData, { refetch }] = createResource(
    () => ({
      page: page(),
      limit: 24,
      mimeType: mimeType() || undefined,
      search: search() || undefined,
    }),
    async (params) => {
      return apiClient.listMedia(params);
    }
  );

  const handleSearch = (e: Event) => {
    const value = (e.target as HTMLInputElement).value;
    setSearch(value);
    setPage(1);
  };

  const handleMimeTypeChange = (e: Event) => {
    const value = (e.target as HTMLSelectElement).value;
    setMimeType(value);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleUpload = async (files: FileList) => {
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const uploaded = await apiClient.uploadMedia(file);
        refetch();
      }
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
    }
  };

  const handleFileInputChange = (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (target.files) handleUpload(target.files);
    target.value = '';
  };

  const getMimeIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return imageIcon;
    if (mimeType.startsWith('video/')) return videoIcon;
    return fileIcon;
  };

  if (!open) return null;

  return (
    <div class="modal-overlay" onClick={onClose}>
      <div class="modal modal-xl" onClick={(e) => e.stopPropagation()}>
        <header class="modal-header">
          <h2>Selecionar mídia</h2>
          <div class="modal-header-actions">
            <label class="upload-btn">
              {uploadIcon} Upload
              <input type="file" multiple onChange={handleFileInputChange} style={{ display: 'none' }} />
            </label>
            <Button variant="ghost" size="sm" onClick={onClose}>
              {closeIcon}
            </Button>
          </div>
        </header>

        <div class="modal-body">
          <div class="media-picker">
            <div class="picker-toolbar">
              <div class="search-box">
                <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
                <input
                  type="search"
                  placeholder="Buscar arquivos..."
                  value={search()}
                  onInput={handleSearch}
                />
              </div>
              <select value={mimeType()} onChange={handleMimeTypeChange} class="mime-filter">
                <option value="">Todos os tipos</option>
                <option value="image/">Imagens</option>
                <option value="video/">Vídeos</option>
                <option value="audio/">Áudios</option>
                <option value="application/pdf">PDFs</option>
              </select>
              <div class="picker-stats">
                {mediaData()?.total ?? 0} arquivos
              </div>
            </div>

            <div class="media-grid" role="grid">
              <For each={mediaData()?.data || []}>
                {(media: Media) => (
                  <Card class="media-card" role="gridcell" tabIndex={0} onClick={() => onSelect(media)}>
                    <div class="media-thumbnail">
                      <Show when={media.mime_type.startsWith('image/')}>
                        <img src={apiClient.mediaUrl(media.url)} alt={media.title || media.filename} loading="lazy" />
                      </Show>
                      <Show when={!media.mime_type.startsWith('image/')}>
                        <div class="media-icon">
                          {getMimeIcon(media.mime_type)}
                        </div>
                      </Show>
                      <Show when={uploading()}>
                        <div class="upload-overlay">Processando...</div>
                      </Show>
                    </div>
                    <div class="media-info">
                      <h4>{media.title || media.filename}</h4>
                      <p class="media-meta">
                        {media.mime_type} · {formatBytes(media.size)}
                      </p>
                    </div>
                  </Card>
                )}
              </For>
              <Show when={!mediaData.loading && (!mediaData()?.data || mediaData()?.data.length === 0)}>
                <div class="empty-state" style={{ 'grid-column': '1 / -1' }}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                  <p>Nenhum arquivo encontrado</p>
                </div>
              </Show>
            </div>

            {(() => {
              const data = mediaData();
              const total = data?.total ?? 0;
              return total > 24 ? (
                <nav class="pagination" aria-label="Paginação">
                  <Button variant="secondary" size="sm" disabled={page() <= 1} onClick={() => handlePageChange(page() - 1)}>
                    Anterior
                  </Button>
                  <span class="pagination-info">Página {page()} de {Math.ceil(total / 24)}</span>
                  <Button variant="secondary" size="sm" disabled={page() >= Math.ceil(total / 24)} onClick={() => handlePageChange(page() + 1)}>
                    Próxima
                  </Button>
                </nav>
              ) : null;
            })()}
          </div>
        </div>

        <footer class="modal-footer">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </footer>
      </div>
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}