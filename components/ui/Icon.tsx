// Font Awesome as tree-shaken SVG (D5). Names are the old "fa-…" class names without the prefix.
// Deep imports: only the icons listed here end up in the bundle. The <svg> is the exact markup the Font Awesome
// React component renders (same classes, so @fortawesome/fontawesome-svg-core/styles.css styles it), but without
// shipping the Font Awesome runtime (~31 KB gzip) to every page.
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons/faWhatsapp";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons/faArrowLeft";
import { faArrowUp } from "@fortawesome/free-solid-svg-icons/faArrowUp";
import { faArrowsUpDown } from "@fortawesome/free-solid-svg-icons/faArrowsUpDown";
import { faBars } from "@fortawesome/free-solid-svg-icons/faBars";
import { faBookOpen } from "@fortawesome/free-solid-svg-icons/faBookOpen";
import { faBoxOpen } from "@fortawesome/free-solid-svg-icons/faBoxOpen";
import { faCartShopping } from "@fortawesome/free-solid-svg-icons/faCartShopping";
import { faCheck } from "@fortawesome/free-solid-svg-icons/faCheck";
import { faCircleCheck } from "@fortawesome/free-solid-svg-icons/faCircleCheck";
import { faCircleExclamation } from "@fortawesome/free-solid-svg-icons/faCircleExclamation";
import { faCircleInfo } from "@fortawesome/free-solid-svg-icons/faCircleInfo";
import { faCirclePlus } from "@fortawesome/free-solid-svg-icons/faCirclePlus";
import { faCircleQuestion } from "@fortawesome/free-solid-svg-icons/faCircleQuestion";
import { faCircleXmark } from "@fortawesome/free-solid-svg-icons/faCircleXmark";
import { faClipboardList } from "@fortawesome/free-solid-svg-icons/faClipboardList";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons/faEnvelope";
import { faEye } from "@fortawesome/free-solid-svg-icons/faEye";
import { faEyeSlash } from "@fortawesome/free-solid-svg-icons/faEyeSlash";
import { faFilePdf } from "@fortawesome/free-solid-svg-icons/faFilePdf";
import { faFloppyDisk } from "@fortawesome/free-solid-svg-icons/faFloppyDisk";
import { faHouse } from "@fortawesome/free-solid-svg-icons/faHouse";
import { faLightbulb } from "@fortawesome/free-solid-svg-icons/faLightbulb";
import { faList } from "@fortawesome/free-solid-svg-icons/faList";
import { faListUl } from "@fortawesome/free-solid-svg-icons/faListUl";
import { faLocationDot } from "@fortawesome/free-solid-svg-icons/faLocationDot";
import { faLock } from "@fortawesome/free-solid-svg-icons/faLock";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons/faMagnifyingGlass";
import { faPaste } from "@fortawesome/free-solid-svg-icons/faPaste";
import { faPenToSquare } from "@fortawesome/free-solid-svg-icons/faPenToSquare";
import { faPills } from "@fortawesome/free-solid-svg-icons/faPills";
import { faPlus } from "@fortawesome/free-solid-svg-icons/faPlus";
import { faRightFromBracket } from "@fortawesome/free-solid-svg-icons/faRightFromBracket";
import { faRotateRight } from "@fortawesome/free-solid-svg-icons/faRotateRight";
import { faShareNodes } from "@fortawesome/free-solid-svg-icons/faShareNodes";
import { faSpinner } from "@fortawesome/free-solid-svg-icons/faSpinner";
import { faStar } from "@fortawesome/free-solid-svg-icons/faStar";
import { faTrash } from "@fortawesome/free-solid-svg-icons/faTrash";
import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons/faTriangleExclamation";
import { faTurnUp } from "@fortawesome/free-solid-svg-icons/faTurnUp";
import { faUserPlus } from "@fortawesome/free-solid-svg-icons/faUserPlus";
import { faXmark } from "@fortawesome/free-solid-svg-icons/faXmark";

const ICONS = {
  // every fa-… class used in legacy/ (grep -oh "fa-[a-z-]*")
  "arrow-up": faArrowUp,
  "arrows-up-down": faArrowsUpDown,
  bars: faBars,
  "book-open": faBookOpen,
  "box-open": faBoxOpen,
  "cart-shopping": faCartShopping,
  check: faCheck,
  "circle-check": faCircleCheck,
  "circle-exclamation": faCircleExclamation,
  "circle-info": faCircleInfo,
  "circle-question": faCircleQuestion,
  "circle-xmark": faCircleXmark,
  "clipboard-list": faClipboardList,
  edit: faPenToSquare,
  envelope: faEnvelope,
  "exclamation-triangle": faTriangleExclamation,
  eye: faEye,
  "eye-slash": faEyeSlash,
  "file-pdf": faFilePdf,
  home: faHouse,
  "info-circle": faCircleInfo,
  lightbulb: faLightbulb,
  list: faList,
  "list-ul": faListUl,
  "location-dot": faLocationDot,
  lock: faLock,
  "magnifying-glass": faMagnifyingGlass,
  paste: faPaste,
  "pen-to-square": faPenToSquare,
  pills: faPills,
  plus: faPlus,
  "plus-circle": faCirclePlus,
  "right-from-bracket": faRightFromBracket,
  "rotate-right": faRotateRight,
  save: faFloppyDisk,
  spinner: faSpinner,
  star: faStar,
  trash: faTrash,
  "triangle-exclamation": faTriangleExclamation,
  "turn-up": faTurnUp,
  "user-plus": faUserPlus,
  whatsapp: faWhatsapp,
  xmark: faXmark,
  // new pages
  "arrow-left": faArrowLeft,
  "share-nodes": faShareNodes,
} as const;

export type IconName = keyof typeof ICONS;

type Props = {
  name: IconName;
  className?: string;
  /** The old "fa-fw" (fixed width). Otherwise auto width, as in Font Awesome 6. */
  fw?: boolean;
  spin?: boolean;
  rotation?: 90 | 180 | 270;
  style?: React.CSSProperties;
};

export function Icon({ name, className, fw, spin, rotation, style }: Props) {
  const def: IconDefinition = ICONS[name];
  const [width, height, , , path] = def.icon;
  const classes = ["svg-inline--fa", `fa-${def.iconName}`, className, fw ? "fa-fw" : "fa-width-auto", spin ? "fa-spin" : "", rotation ? `fa-rotate-${rotation}` : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <svg data-prefix={def.prefix} data-icon={def.iconName} className={classes} role="img" viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={style}>
      {Array.isArray(path) ? path.map((d, i) => <path key={i} fill="currentColor" d={d} />) : <path fill="currentColor" d={path} />}
    </svg>
  );
}
