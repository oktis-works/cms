import { ContentList as ContentListComponent } from '../../components/content/ContentList';

interface Props {
  contentType: string;
}

export function ContentList(props: Props) {
  return <ContentListComponent contentType={props.contentType} />;
}