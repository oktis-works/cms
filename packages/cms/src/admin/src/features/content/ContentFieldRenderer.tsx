import { createSignal, For, Show, Switch, Match, Index } from 'solid-js';
import { apiClient } from '../../lib/api';

export interface FieldRendererProps {
  field: any;
  group: any;
  value: any;
  onChange: (value: any) => void;
  fieldTypes: any[];
  onMediaPickerOpen?: (target: { field: any; group: any }) => void;
  onRelationshipPickerOpen?: (target: { field: any; group: any }) => void;
}

const fieldTypeComponents: Record<string, (props: FieldRendererProps) => any> = {};

export function registerFieldRenderer(type: string, component: (props: FieldRendererProps) => any) {
  fieldTypeComponents[type] = component;
}

const UPLOAD_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`;
const LINK_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
const TRASH_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;
const PLUS_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
const EYE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const IMAGE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`;
const VIDEO_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`;
const FILE_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;

function Icon({ icon }: { icon: string }) {
  return <span innerHTML={icon} />;
}

function renderLabel(label: string, required: boolean, htmlFor: string) {
  return (
    <label for={htmlFor} class="field-label">
      {label}
      {required && <span class="required-indicator" aria-hidden="true">*</span>}
    </label>
  );
}

export function ContentFieldRenderer(props: FieldRendererProps) {
  const { field, group, value, onChange, fieldTypes, onMediaPickerOpen, onRelationshipPickerOpen } = props;
  const fieldTypeInfo = fieldTypes.find((ft) => ft.type === field.type);
  const isRequired = field.required;
  const fieldKey = field.key || field.name;
  const [activeTab, setActiveTab] = createSignal<string>('');

  const CustomRenderer = fieldTypeComponents[field.type];

  if (CustomRenderer) {
    return <CustomRenderer {...props} />;
  }

  const getLabel = () => field.label || fieldKey;
  const getDescription = () => field.instructions;

  return (
    <div class={`field-renderer field-renderer--${field.type}`} data-field-type={field.type}>
      {renderLabel(getLabel(), isRequired, fieldKey)}
      {getDescription() && <p class="field-description">{getDescription()}</p>}

      <Switch>
        <Match when="text">
          <input
            name={fieldKey}
            type="text"
            value={value || ''}
            onInput={(val) => onChange(val)}
            placeholder={field.config?.placeholder}
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          />
        </Match>
        <Match when="textarea">
          <div class="field-renderer__textarea">
            <textarea
              name={fieldKey}
              value={value || ''}
              onInput={(val) => onChange(val)}
              rows={field.config?.rows || 4}
              placeholder={field.config?.placeholder}
              disabled={field.isLocked}
              required={isRequired}
              id={fieldKey}
            />
          </div>
        </Match>
        <Match when="number">
          <input
            name={fieldKey}
            type="number"
            value={value ?? ''}
            onInput={(e) => onChange(e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value))}
            min={field.config?.min}
            max={field.config?.max}
            step={field.config?.step || 'any'}
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          />
        </Match>
        <Match when="range">
          <div class="range-field">
            <input
              name={fieldKey}
              type="range"
              min={field.config?.min || 0}
              max={field.config?.max || 100}
              step={field.config?.step || 1}
              value={value ?? (field.config?.min ?? 0)}
              onInput={(val) => onChange(Number(val))}
              disabled={field.isLocked}
            />
            <output>{value ?? (field.config?.min ?? 0)}</output>
          </div>
        </Match>
        <Match when="email">
          <input
            name={fieldKey}
            type="email"
            value={value || ''}
            onInput={(val) => onChange(val)}
            placeholder="email@exemplo.com"
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          />
        </Match>
        <Match when="url">
          <input
            name={fieldKey}
            type="url"
            value={value || ''}
            onInput={(val) => onChange(val)}
            placeholder="https://exemplo.com"
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          />
        </Match>
        <Match when="password">
          <input
            name={fieldKey}
            type="password"
            value={value || ''}
            onInput={(val) => onChange(val)}
            placeholder="••••••••"
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          />
        </Match>
        <Match when="slug">
          <input
            name={fieldKey}
            type="text"
            value={value || ''}
            onInput={(e) => onChange(e.currentTarget.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''))}
            placeholder="slug-automatico"
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          />
        </Match>
        <Match when="wysiwyg">
          <div class="wysiwyg-field">
            <div class="wysiwyg-toolbar" role="toolbar">
              <button type="button" class="btn btn-ghost btn-sm" onClick={() => document.execCommand('bold')}>
                <strong>B</strong>
              </button>
              <button type="button" class="btn btn-ghost btn-sm" onClick={() => document.execCommand('italic')}>
                <em>I</em>
              </button>
              <button type="button" class="btn btn-ghost btn-sm" onClick={() => document.execCommand('createLink')}>
                <Icon icon={LINK_ICON} />
              </button>
              <button type="button" class="btn btn-ghost btn-sm" onClick={() => {
                if (onMediaPickerOpen) onMediaPickerOpen({ field, group });
              }}>
                <Icon icon={UPLOAD_ICON} /> Imagem
              </button>
            </div>
            <div
              contentEditable
              class="wysiwyg-editor"
              onInput={(e) => onChange(e.currentTarget.innerHTML)}
              ref={(el) => { if (el) el.innerHTML = value || ''; }}
            />
          </div>
        </Match>

        <Match when="image">
          <div class="media-field">
            <Show when={value}>
              <div class="media-preview">
                <img src={apiClient.mediaUrl(value)} alt="" />
                <div class="media-actions">
                  <button type="button" class="btn btn-ghost btn-sm" onClick={() => onMediaPickerOpen?.({ field, group })}>
                    <Icon icon={EYE_ICON} /> Alterar
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => onChange(null)}>
                    <Icon icon={TRASH_ICON} /> Remover
                  </button>
                </div>
              </div>
            </Show>
            <Show when={!value}>
              <button type="button" class="btn btn-outline" onClick={() => onMediaPickerOpen?.({ field, group })}>
                <Icon icon={UPLOAD_ICON} /> Selecionar imagem
              </button>
            </Show>
          </div>
        </Match>

        <Match when="gallery">
          <div class="gallery-field">
            <Show when={value && Array.isArray(value) && value.length > 0}>
              <div class="gallery-grid">
                <For each={value}>
                  {(mediaId: string) => (
                    <div class="gallery-item">
                      <img src={apiClient.mediaUrl(mediaId)} alt="" />
                      <button type="button" class="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => onChange(value.filter((id: string) => id !== mediaId))}>
                        <Icon icon={TRASH_ICON} />
                      </button>
                    </div>
                  )}
                </For>
              </div>
            </Show>
            <button type="button" class="btn btn-outline" onClick={() => onMediaPickerOpen?.({ field, group })}>
              <Icon icon={PLUS_ICON} /> Adicionar imagens
            </button>
          </div>
        </Match>

        <Match when="file">
          <div class="file-field">
            <Show when={value}>
              <div class="file-preview">
                <a href={apiClient.mediaUrl(value)} target="_blank" rel="noopener">
                  <Icon icon={FILE_ICON} /> Ver arquivo
                </a>
                <button type="button" class="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => onChange(null)}>
                  <Icon icon={TRASH_ICON} /> Remover
                </button>
              </div>
            </Show>
            <Show when={!value}>
              <button type="button" class="btn btn-outline" onClick={() => onMediaPickerOpen?.({ field, group })}>
                <Icon icon={UPLOAD_ICON} /> Selecionar arquivo
              </button>
            </Show>
          </div>
        </Match>

        <Match when="select">
          <select
            name={fieldKey}
            value={value || ''}
            onChange={(val) => onChange(val)}
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          >
            <option value="">Selecione...</option>
            {field.config?.options?.map((opt: any) => (
              <option value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </Match>

        <Match when="checkbox">
          <div class="checkbox-field">
            <For each={field.config?.options || []}>
              {(opt: any) => (
                <label class="checkbox-option">
                  <input
                    type="checkbox"
                    name={fieldKey}
                    checked={Array.isArray(value) && value.includes(opt.value)}
                    onChange={(e) => {
                      const current = Array.isArray(value) ? value : [];
                      const next = e.currentTarget.checked
                        ? [...current, opt.value]
                        : current.filter((v: string) => v !== opt.value);
                      onChange(next);
                    }}
                    disabled={field.isLocked}
                  />
                  <span>{opt.label}</span>
                </label>
              )}
            </For>
          </div>
        </Match>

        <Match when="radio">
          <div class="radio-field">
            <For each={field.config?.options || []}>
              {(opt: any) => (
                <label class="radio-option">
                  <input
                    type="radio"
                    name={fieldKey}
                    value={opt.value}
                    checked={value === opt.value}
                    onChange={(val) => onChange(val)}
                    disabled={field.isLocked}
                  />
                  <span>{opt.label}</span>
                </label>
              )}
            </For>
          </div>
        </Match>

        <Match when="true_false">
          <input
            type="checkbox"
            name={fieldKey}
            checked={value === true}
            onChange={(val) => onChange(val)}
            disabled={field.isLocked}
            id={fieldKey}
          />
        </Match>

        <Match when="link">
          <div class="link-field">
            <input
              name={`${fieldKey}_url`}
              type="url"
              placeholder="URL"
              value={value?.url || ''}
              onInput={(val) => onChange({ ...value, url: val })}
              disabled={field.isLocked}
            />
            <label>
              <input
                type="checkbox"
                name={`${fieldKey}_target`}
                checked={value?.target === '_blank'}
                onChange={(val) => onChange({ ...value, target: val ? '_blank' : '_self' })}
                disabled={field.isLocked}
              />
              Abrir em nova aba
            </label>
          </div>
        </Match>

        <Match when="color_picker">
          <input
            name={fieldKey}
            type="color"
            value={value || '#000000'}
            onInput={(val) => onChange(val)}
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          />
        </Match>

        <Match when="date_picker">
          <input
            name={fieldKey}
            type="date"
            value={value || ''}
            onInput={(val) => onChange(val)}
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          />
        </Match>

        <Match when="time_picker">
          <input
            name={fieldKey}
            type="time"
            value={value || ''}
            onInput={(val) => onChange(val)}
            disabled={field.isLocked}
            required={isRequired}
            id={fieldKey}
          />
        </Match>

        <Match when="date_time_picker">
          <div class="datetime-field">
            <input
              name={`${fieldKey}_date`}
              type="date"
              value={value ? value.split('T')[0] : ''}
              onInput={(val) => {
                const timePart = value && value.includes('T') ? value.split('T')[1] : '00:00';
                onChange(`${val}T${timePart}`);
              }}
              disabled={field.isLocked}
              required={isRequired}
            />
            <input
              name={`${fieldKey}_time`}
              type="time"
              value={value && value.includes('T') ? value.split('T')[1] : ''}
              onInput={(val) => {
                const datePart = value ? value.split('T')[0] : new Date().toISOString().split('T')[0];
                onChange(`${datePart}T${val}`);
              }}
              disabled={field.isLocked}
              required={isRequired}
            />
          </div>
        </Match>

        <Match when="oembed">
          <div class="oembed-field">
            <input
              name={fieldKey}
              type="url"
              placeholder="Cole a URL do vídeo, tweet, etc."
              value={value || ''}
              onInput={(val) => onChange(val)}
              disabled={field.isLocked}
              required={isRequired}
              id={fieldKey}
            />
            <Show when={value}>
              <div class="oembed-preview">
                <iframe src={value} frameborder="0" allowfullscreen></iframe>
              </div>
            </Show>
          </div>
        </Match>

        <Match when="google_map">
          <div class="google-map-field">
            <p class="field-placeholder">Campo Google Maps - Requer configuração de API Key</p>
            <textarea
              name={fieldKey}
              value={JSON.stringify(value || {}, null, 2)}
              onInput={(e) => {
                try { onChange(JSON.parse(e.currentTarget.value)); } catch { onChange({}); }
              }}
              rows={5}
              placeholder='{"address": "", "lat": 0, "lng": 0}'
              disabled={field.isLocked}
            />
          </div>
        </Match>

        <Match when="page_link">
          <div class="page-link-field">
            <p class="field-placeholder">Seletor de página - Use o seletor de relacionamento</p>
            <button type="button" class="btn btn-outline" onClick={() => onRelationshipPickerOpen?.({ field, group })}>
              Selecionar página
            </button>
            <Show when={value}>
              <div class="selected-item">
                <span>ID: {value}</span>
                <button type="button" class="btn btn-ghost btn-sm" onClick={() => onChange(null)}>
                  <Icon icon={TRASH_ICON} />
                </button>
              </div>
            </Show>
          </div>
        </Match>

        <Match when="post_object">
          <div class="post-object-field">
            <p class="field-placeholder">Seletor de post - Use o seletor de relacionamento</p>
            <button type="button" class="btn btn-outline" onClick={() => onRelationshipPickerOpen?.({ field, group })}>
              Selecionar post
            </button>
            <Show when={value}>
              <div class="selected-item">
                <span>ID: {value}</span>
                <button type="button" class="btn btn-ghost btn-sm" onClick={() => onChange(null)}>
                  <Icon icon={TRASH_ICON} />
                </button>
              </div>
            </Show>
          </div>
        </Match>

        <Match when="relationship">
          <div class="relationship-field">
            <Show when={value && Array.isArray(value) && value.length > 0}>
              <div class="selected-items">
                <For each={value}>
                  {(itemId: string) => (
                    <div class="selected-item">
                      <span>{itemId}</span>
                      <button type="button" class="btn btn-ghost btn-sm" onClick={() => onChange(value.filter((id: string) => id !== itemId))}>
                        <Icon icon={TRASH_ICON} />
                      </button>
                    </div>
                  )}
                </For>
              </div>
            </Show>
            <button type="button" class="btn btn-outline" onClick={() => onRelationshipPickerOpen?.({ field, group })}>
              <Icon icon={PLUS_ICON} /> Adicionar relacionamento
            </button>
          </div>
        </Match>

        <Match when="taxonomy">
          <div class="taxonomy-field">
            <select
              name={fieldKey}
              multiple={true}
              value={value || []}
              onChange={(e) => {
                const selected = Array.from(e.currentTarget.selectedOptions).map((o) => o.value);
                onChange(selected);
              }}
              disabled={field.isLocked}
              id={fieldKey}
            >
              {field.config?.terms?.map((t: any) => (
                <option value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        </Match>

        <Match when="user">
          <div class="user-field">
            <select
              name={fieldKey}
              multiple={field.config?.multiple}
              value={field.config?.multiple ? (value || []) : (value || '')}
              onChange={(e) => {
                if (field.config?.multiple) {
                  const selected = Array.from(e.currentTarget.selectedOptions).map((o) => o.value);
                  onChange(selected);
                } else {
                  onChange(e.currentTarget.value);
                }
              }}
              disabled={field.isLocked}
              id={fieldKey}
            >
              {field.config?.users?.map((u: any) => (
                <option value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        </Match>

        <Match when="group">
          <div class="group-field card">
            <h4>{getLabel()}</h4>
            <For each={field.subFields || []}>
              {(subField: any) => (
                <ContentFieldRenderer
                  field={subField}
                  group={group}
                  value={value?.[subField.key || subField.name]}
                  onChange={(v) => onChange({ ...value, [subField.key || subField.name]: v })}
                  fieldTypes={fieldTypes}
                  onMediaPickerOpen={onMediaPickerOpen}
                  onRelationshipPickerOpen={onRelationshipPickerOpen}
                />
              )}
            </For>
          </div>
        </Match>

        <Match when="clone">
          <div class="clone-field">
            <p class="field-placeholder">Campo clonado - expandido no load</p>
            <pre>{JSON.stringify(value, null, 2)}</pre>
          </div>
        </Match>

        <Match when="repeater">
          <div class="repeater-field">
            <Show when={value && Array.isArray(value) && value.length > 0}>
              <For each={value}>
                {(item: any, index) => (
                  <div class="repeater-item card">
                    <div class="repeater-item-header">
                      <span>Item {index() + 1}</span>
                      <button type="button" class="btn btn-ghost btn-sm" onClick={() => onChange(value.filter((_: any, i: number) => i !== index()))}>
                        <Icon icon={TRASH_ICON} />
                      </button>
                    </div>
                    <For each={field.layouts?.[0]?.subFields || field.subFields || []}>
                      {(subField: any) => (
                        <ContentFieldRenderer
                          field={subField}
                          group={group}
                          value={item?.[subField.key || subField.name]}
                          onChange={(v) => {
                            const next = [...value];
                            next[index()] = { ...next[index()], [subField.key || subField.name]: v };
                            onChange(next);
                          }}
                          fieldTypes={fieldTypes}
                          onMediaPickerOpen={onMediaPickerOpen}
                          onRelationshipPickerOpen={onRelationshipPickerOpen}
                        />
                      )}
                    </For>
                  </div>
                )}
              </For>
            </Show>
            <button type="button" class="btn btn-outline" onClick={() => onChange([...(value || []), {}])}>
              <Icon icon={PLUS_ICON} /> Adicionar item
            </button>
          </div>
        </Match>

        <Match when="flexible_content">
          <div class="flexible-content-field">
            <Show when={value && Array.isArray(value) && value.length > 0}>
              <For each={value}>
                {(layout: any, index) => (
                  <div class="flexible-layout-item card">
                    <div class="flexible-layout-header">
                      <span>{layout.fc_layout || layout.acf_fc_layout || 'Layout'}</span>
                      <button type="button" class="btn btn-ghost btn-sm" onClick={() => onChange(value.filter((_: any, i: number) => i !== index()))}>
                        <Icon icon={TRASH_ICON} />
                      </button>
                    </div>
                    <For each={layout.subFields || field.layouts?.find((l: any) => l.name === layout.fc_layout)?.subFields || []}>
                      {(subField: any) => (
                        <ContentFieldRenderer
                          field={subField}
                          group={group}
                          value={layout[subField.key || subField.name]}
                          onChange={(v) => {
                            const next = [...value];
                            next[index()] = { ...next[index()], [subField.key || subField.name]: v };
                            onChange(next);
                          }}
                          fieldTypes={fieldTypes}
                          onMediaPickerOpen={onMediaPickerOpen}
                          onRelationshipPickerOpen={onRelationshipPickerOpen}
                        />
                      )}
                    </For>
                  </div>
                )}
              </For>
            </Show>
            <div class="layout-selector">
              <span>Adicionar layout:</span>
              <For each={field.layouts || []}>
                {(layout: any) => (
                  <button
                    type="button"
                    class="btn btn-outline btn-sm"
                    onClick={() => onChange([...(value || []), { fc_layout: layout.name, ...Object.fromEntries(layout.subFields.map((sf: any) => [sf.key || sf.name, ''])) }])}
                  >
                    {layout.label}
                  </button>
                )}
              </For>
            </div>
          </div>
        </Match>

        <Match when="message">
          <div class="message-field">
            <div class={`message-field__${field.config?.type || 'info'}`}>
              {field.config?.message || field.instructions || 'Mensagem informativa'}
            </div>
          </div>
        </Match>

        <Match when="accordion">
          <div class="accordion-field">
            <details>
              <summary>{getLabel()}</summary>
              <For each={field.subFields || []}>
                {(subField: any) => (
                  <ContentFieldRenderer
                    field={subField}
                    group={group}
                    value={value?.[subField.key || subField.name]}
                    onChange={(v) => onChange({ ...value, [subField.key || subField.name]: v })}
                    fieldTypes={fieldTypes}
                    onMediaPickerOpen={onMediaPickerOpen}
                    onRelationshipPickerOpen={onRelationshipPickerOpen}
                  />
                )}
              </For>
            </details>
          </div>
        </Match>

        <Match when="tab">
          <div class="tab-field">
            <div class="tab-list">
              <For each={field.layouts || []}>
                {(layout: any) => (
                  <button
                    type="button"
                    class={`tab ${activeTab() === layout.name ? 'active' : ''}`}
                    onClick={() => setActiveTab(layout.name)}
                  >
                    {layout.label}
                  </button>
                )}
              </For>
            </div>
            <For each={field.layouts || []}>
              {(layout: any) => (
                <Show when={activeTab() === layout.name}>
                  <div class="tab-panel">
                    <For each={layout.subFields || []}>
                      {(subField: any) => (
                        <ContentFieldRenderer
                          field={subField}
                          group={group}
                          value={value?.[subField.key || subField.name]}
                          onChange={(v) => onChange({ ...value, [subField.key || subField.name]: v })}
                          fieldTypes={fieldTypes}
                          onMediaPickerOpen={onMediaPickerOpen}
                          onRelationshipPickerOpen={onRelationshipPickerOpen}
                        />
                      )}
                    </For>
                  </div>
                </Show>
              )}
            </For>
          </div>
        </Match>

        <Match when={true}>
          <div class="unknown-field">
            <p class="field-placeholder">Tipo de campo não suportado: {field.type}</p>
            <pre>{JSON.stringify(value, null, 2)}</pre>
          </div>
        </Match>
      </Switch>
    </div>
  );
}

function setActiveTab(name: string) {
  console.log('Switch to tab:', name);
}