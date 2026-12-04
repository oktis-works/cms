import { ContentEditor as EditorComponent } from '../../components/content/ContentEditor';

interface Props {
  initialType?: string;
  type?: string;
  id?: string;
  singleton?: boolean;
}

export function Editor(props: Props) {
  return <EditorComponent initialType={props.initialType ?? props.type} singleton={props.singleton} />;
}