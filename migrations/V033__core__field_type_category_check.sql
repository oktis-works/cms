-- @okcms domain=core_schema provider=postgres
-- V033__core__field_type_category_check.sql
--
-- The Admin groups field types by `category`, and the field registry drops any
-- value outside the canonical set — a plugin type shipped with `content` instead
-- of `conteudo` disappeared from the picker without an error. Normalize the one
-- legacy value that shipped and constrain the column so the state cannot recur.

UPDATE field_type_extensions SET category = 'conteudo' WHERE category = 'content';

ALTER TABLE field_type_extensions
    DROP CONSTRAINT IF EXISTS field_type_extensions_category_check;

ALTER TABLE field_type_extensions
    ADD CONSTRAINT field_type_extensions_category_check
    CHECK (category IN ('basico', 'conteudo', 'escolha', 'relacional', 'estrutura'));
