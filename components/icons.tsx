import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Backpack,
  Banknote,
  Calendar,
  CalendarCheck2,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ClipboardList,
  Clock,
  Eye,
  FileDown,
  FileUp,
  FlagTriangleLeft,
  FlagTriangleRight,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  Hourglass,
  Info,
  LayoutDashboard,
  ListTodo,
  Loader2,
  type LucideIcon,
  type LucideProps,
  Mail,
  MinusCircle,
  Moon,
  MoreHorizontal,
  MoreVertical,
  Network,
  PencilLineIcon,
  PieChart,
  PlusCircle,
  RefreshCw,
  Search,
  Settings,
  Smile,
  Star,
  SunMedium,
  Ticket,
  UploadCloudIcon,
  Users2,
  XIcon,
} from "lucide-react";
import type * as React from "react";

import { cn } from "#/lib/utils";

export type Icon = LucideIcon | React.FC<LucideProps>;

export const Icons = {
  sun: SunMedium,
  moon: Moon,
  minusCircle: MinusCircle,
  calendar: Calendar,
  camera: Camera,
  check: Check,
  chevronsUpDown: ChevronsUpDown,
  chevronLeft: ChevronLeft,
  graduationCap: GraduationCap,
  backpack: Backpack,
  users2: Users2,
  listTodo: ListTodo,
  ticket: Ticket,
  settings: Settings,
  chevronDown: ChevronDown,
  chevronRight: ChevronRight,
  search: Search,
  layoutDashboard: LayoutDashboard,
  clipboardList: ClipboardList,
  banknote: Banknote,
  network: Network,
  pieChart: PieChart,
  mail: Mail,
  plusCircle: PlusCircle,
  moreHorizontal: MoreHorizontal,
  moreVertical: MoreVertical,
  xIcon: XIcon,
  starOutline: Star,
  heartPulse: HeartPulse,
  helpCircle: HelpCircle,
  alertCircle: AlertCircle,
  uploadCloudIcon: UploadCloudIcon,
  PencilLine: PencilLineIcon,
  hourglass: Hourglass,
  info: Info,
  calendarCheck2: CalendarCheck2,
  arrowLeft: ArrowLeft,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  clock: Clock,
  eye: Eye,
  refreshCw: RefreshCw,
  flagTriangleLeft: FlagTriangleLeft,
  flagTriangleRight: FlagTriangleRight,
  loaderCircle: Loader2,
  fileDown: FileDown,
  fileUp: FileUp,

  logo: ({ className, ...props }: LucideProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-1 0 185 46"
      fill="none"
      className={cn("text-shamiri-new-blue", className)}
      {...props}
    >
      <path
        d="M138.568 19.5679V43.9577H130.592V20.8811H122.359V43.9577H114.378V20.8811H106.147V43.9577H98.1665V19.5827C98.1665 15.7341 101.272 12.6173 105.106 12.6173H130.592V12.6001H131.633C135.465 12.6001 138.571 15.7218 138.571 19.5654L138.568 19.5679Z"
        fill="currentColor"
      />
      <path
        d="M58.3687 19.5852V43.9504H50.393V20.8837H40.6547V43.9504H32.674V6.96534C32.674 3.11679 35.7794 0 39.6138 0H40.2152C40.4558 0 40.6522 0.197109 40.6522 0.438568V12.6199H51.4313C55.2633 12.6199 58.3687 15.7367 58.3687 19.5852Z"
        fill="currentColor"
      />
      <path
        d="M171.749 19.3364V19.3709C171.749 19.462 171.675 19.5384 171.582 19.5384H161.09V43.9504H153.109V13.056C153.109 12.8145 153.303 12.6199 153.544 12.6199H165.054C168.749 12.6199 171.746 15.6258 171.746 19.3364H171.749Z"
        fill="currentColor"
      />
      <path
        d="M92.3769 19.738C91.4417 18.1586 90.2682 16.7419 88.9132 15.5445C86.041 13.0535 82.3171 11.5505 78.2494 11.5505C69.1592 11.5505 61.7898 19.0407 61.7898 28.2752C61.7898 37.5098 69.1592 45.0024 78.2494 45.0024C81.8089 45.0024 85.1107 43.8518 87.8011 41.8955V43.9528H94.8956V28.9898C94.8956 25.6019 93.9726 22.431 92.3794 19.738H92.3769ZM78.2494 37.0121C73.5018 37.0121 69.6502 33.0995 69.6502 28.2752C69.6502 23.451 73.5018 19.5408 78.2494 19.5408C82.997 19.5408 86.8438 23.4535 86.8438 28.2752C86.8438 33.097 82.9921 37.0121 78.2494 37.0121Z"
        fill="currentColor"
      />
      <path
        d="M149.841 13.0559V43.9503H141.86V19.5852C141.86 15.7366 144.966 12.6198 148.8 12.6198H149.404C149.642 12.6198 149.839 12.8145 149.839 13.0559H149.841ZM145.867 2.92944C143.665 2.92944 141.878 4.7256 141.878 6.93568C141.878 9.14577 143.662 10.9395 145.867 10.9395C148.071 10.9395 149.856 9.14823 149.856 6.93568C149.856 4.72314 148.071 2.92944 145.867 2.92944Z"
        fill="currentColor"
      />
      <path
        d="M183.001 13.056V43.9504H175.02V19.5852C175.02 15.7367 178.131 12.6199 181.96 12.6199H182.564C182.805 12.6199 182.998 12.8146 182.998 13.056H183.001ZM179.014 2.94678C176.812 2.94678 175.023 4.73801 175.023 6.95056C175.023 9.1631 176.812 10.9568 179.014 10.9568C181.216 10.9568 183.003 9.16064 183.003 6.95056C183.003 4.74047 181.219 2.94678 179.014 2.94678Z"
        fill="currentColor"
      />
      <path
        d="M26.5048 19.5657L16.9457 29.16H2.74695L12.306 19.5657H26.5048Z"
        fill="var(--color-shamiri-lime)"
      />
      <path
        d="M20.3646 11.4789L2.74879 29.1621L2.52049 28.9329C-0.840164 25.5599 -0.840164 20.0901 2.52049 16.7196L14.0533 5.14679C14.2227 4.97679 14.4951 4.97679 14.6621 5.14679L20.3646 10.8679C20.534 11.0379 20.534 11.3114 20.3646 11.4789Z"
        fill="currentColor"
      />
      <path
        d="M26.7274 32.0082L13.9304 44.8523C13.7635 45.0198 13.4934 45.0198 13.3216 44.8523L7.61903 39.1287C7.4521 38.9612 7.4521 38.6853 7.61903 38.5177L26.504 19.5657L26.7274 19.7899C30.0881 23.1629 30.0881 28.6352 26.7274 32.0082Z"
        fill="currentColor"
      />
    </svg>
  ),
  /** Standalone One Shamiri folded-ribbon S emblem for compact app-shell headers and mobile bars. */
  logoMark: ({ className, ...props }: LucideProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-70 -2 530 534"
      fill="none"
      className={cn("text-shamiri-new-blue", className)}
      {...props}
    >
      <path
        d="M352.478 192.59L225.363 319.58H36.5215L163.636 192.59H352.478Z"
        fill="var(--color-shamiri-lime)"
      />
      <path
        d="M270.841 85.532L36.5224 319.623L33.5445 316.606C-11.188 271.959 -11.188 199.56 33.5445 154.914L186.907 1.65782C189.14 -0.57344 192.735 -0.57344 194.99 1.65782L270.841 77.4357C273.075 79.6669 273.075 83.3007 270.841 85.5107V85.532Z"
        fill="currentColor"
      />
      <path
        d="M355.456 357.3L185.29 527.343C183.014 529.574 179.419 529.574 177.207 527.343L101.355 451.565C99.0794 449.334 99.0794 445.7 101.355 443.49L352.478 192.611L355.456 195.586C400.189 240.233 400.189 312.632 355.456 357.321V357.3Z"
        fill="currentColor"
      />
    </svg>
  ),
  school: ({ className, ...props }: LucideProps) => (
    <svg
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <circle cx="20" cy="20" r="19.75" stroke="currentColor" strokeWidth="0.5" />
      <path
        stroke="currentColor"
        d="M20 15.9586L25.3333 18.6069V29.2H14.6667V18.6069L20 15.9586ZM20 15.9586V10M10 29.2H30M12 29.2V21.2552H14.6667M28 29.2V21.2552H25.3333M18.6667 29.2V25.2276H21.3333V29.2M20 10.6621H24V13.3103H20M20 22.5793C19.6464 22.5793 19.3072 22.4398 19.0572 22.1915C18.8071 21.9432 18.6667 21.6064 18.6667 21.2552C18.6667 20.904 18.8071 20.5672 19.0572 20.3189C19.3072 20.0705 19.6464 19.931 20 19.931C20.3536 19.931 20.6928 20.0705 20.9428 20.3189C21.1929 20.5672 21.3333 20.904 21.3333 21.2552C21.3333 21.6064 21.1929 21.9432 20.9428 22.1915C20.6928 22.4398 20.3536 22.5793 20 22.5793Z"
      />
    </svg>
  ),
  users: ({ className, ...props }: LucideProps) => (
    <svg
      width="15"
      height="14"
      viewBox="0 0 15 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.83317 12.25V11.0833C9.83317 10.4645 9.58734 9.871 9.14975 9.43342C8.71217 8.99583 8.11868 8.75 7.49984 8.75H3.99984C3.381 8.75 2.78751 8.99583 2.34992 9.43342C1.91234 9.871 1.6665 10.4645 1.6665 11.0833V12.25"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5.74984 6.41667C7.0385 6.41667 8.08317 5.372 8.08317 4.08333C8.08317 2.79467 7.0385 1.75 5.74984 1.75C4.46117 1.75 3.4165 2.79467 3.4165 4.08333C3.4165 5.372 4.46117 6.41667 5.74984 6.41667Z"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.3335 12.25V11.0833C13.3331 10.5663 13.161 10.0641 12.8443 9.65549C12.5275 9.24689 12.0841 8.95505 11.5835 8.82581"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.8335 1.82581C10.3354 1.95431 10.7803 2.24621 11.098 2.65549C11.4156 3.06476 11.5881 3.56812 11.5881 4.08622C11.5881 4.60432 11.4156 5.10769 11.098 5.51696C10.7803 5.92623 10.3354 6.21813 9.8335 6.34664"
      />
    </svg>
  ),
  usersWithOutline: ({ className, ...props }: LucideProps) => (
    <svg
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <circle cx="20" cy="20" r="19.75" fill="none" stroke="currentColor" strokeWidth="0.5" />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M23.6667 27V25.3333C23.6667 24.4493 23.3155 23.6014 22.6904 22.9763C22.0652 22.3512 21.2174 22 20.3333 22H15.3333C14.4493 22 13.6014 22.3512 12.9763 22.9763C12.3512 23.6014 12 24.4493 12 25.3333V27"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.8333 18.6667C19.6743 18.6667 21.1667 17.1743 21.1667 15.3333C21.1667 13.4924 19.6743 12 17.8333 12C15.9924 12 14.5 13.4924 14.5 15.3333C14.5 17.1743 15.9924 18.6667 17.8333 18.6667Z"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M28.667 27.0001V25.3334C28.6664 24.5948 28.4206 23.8774 27.9681 23.2937C27.5156 22.7099 26.8821 22.293 26.167 22.1084"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M23.667 12.1084C24.384 12.292 25.0195 12.709 25.4734 13.2937C25.9272 13.8783 26.1735 14.5974 26.1735 15.3376C26.1735 16.0777 25.9272 16.7968 25.4734 17.3815C25.0195 17.9661 24.384 18.3831 23.667 18.5667"
      />
    </svg>
  ),
  smileyface: Smile,
  schoolMinusOutline: ({ className, ...props }: LucideProps) => (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        d="M10 5.95862L15.3333 8.6069V19.2H4.66667V8.6069L10 5.95862ZM10 5.95862V0M0 19.2H20M2 19.2V11.2552H4.66667M18 19.2V11.2552H15.3333M8.66667 19.2V15.2276H11.3333V19.2M10 0.662069H14V3.31034H10M10 12.5793C9.64638 12.5793 9.30724 12.4398 9.05719 12.1915C8.80714 11.9432 8.66667 11.6064 8.66667 11.2552C8.66667 10.904 8.80714 10.5672 9.05719 10.3189C9.30724 10.0705 9.64638 9.93103 10 9.93103C10.3536 9.93103 10.6928 10.0705 10.9428 10.3189C11.1929 10.5672 11.3333 10.904 11.3333 11.2552C11.3333 11.6064 11.1929 11.9432 10.9428 12.1915C10.6928 12.4398 10.3536 12.5793 10 12.5793Z"
      />
    </svg>
  ),
  clinicalCase: ({ className, ...props }: LucideProps) => (
    <svg
      width="20"
      height="22"
      viewBox="0 0 20 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.0167 4.03019C16.5987 3.58719 16.1019 3.2357 15.5549 2.99586C15.0079 2.75603 14.4215 2.63257 13.8292 2.63257C13.237 2.63257 12.6505 2.75603 12.1036 2.99586C11.5566 3.2357 11.0598 3.58719 10.6417 4.03019L10.0001 4.71657L9.35841 4.03019C8.94034 3.58719 8.44357 3.2357 7.89659 2.99586C7.34961 2.75603 6.76317 2.63257 6.17091 2.63257C5.57864 2.63257 4.9922 2.75603 4.44522 2.99586C3.89824 3.2357 3.40147 3.58719 2.98341 4.03019C1.21674 5.89573 1.10841 9.04603 3.33341 11.4396L10.0001 18.4793L16.6667 11.4396C18.8917 9.04603 18.7834 5.89573 17.0167 4.03019Z"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10.0001 4.71655L7.39174 7.47966C7.06199 7.83072 6.87695 8.30516 6.87695 8.79962C6.87695 9.29409 7.06199 9.76852 7.39174 10.1196C7.7242 10.4678 8.17349 10.6632 8.64174 10.6632C9.11 10.6632 9.55929 10.4678 9.89174 10.1196L11.7751 8.17484C12.2431 7.68583 12.875 7.41154 13.5334 7.41154C14.1918 7.41154 14.8237 7.68583 15.2917 8.17484L17.2917 10.2868"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.9997 13.1996L13.333 11.4397"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12.4997 15.8395L10.833 14.0796"
      />
    </svg>
  ),
  edit: ({ className, strokeWidth, ...props }: LucideProps) => (
    <svg
      width="23"
      height="24"
      viewBox="0 0 23 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M2.76611 21H19.3619"
        stroke="currentColor"
        strokeWidth={strokeWidth || "1.75"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        stroke="currentColor"
        strokeWidth={strokeWidth || "1.75"}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.14904 13.5L13.3689 3.49998C14.1327 2.67155 15.3711 2.67155 16.1349 3.49998C16.8986 4.32841 16.8986 5.67155 16.1349 6.49998L6.91499 16.5L3.22705 17.5L4.14904 13.5Z"
      />
    </svg>
  ),
  delete: ({ className, strokeWidth, ...props }: LucideProps) => (
    <svg
      width="23"
      height="24"
      viewBox="0 0 23 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="currentColor"
        strokeWidth={strokeWidth || "1.75"}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.26611 6H19.8619M5.11009 6V20C5.11009 21.1046 5.93566 22 6.95406 22H16.1739C17.1923 22 18.0179 21.1046 18.0179 20V6M7.87604 6V4C7.87604 2.89543 8.70162 2 9.72001 2H13.408C14.4264 2 15.2519 2.89543 15.2519 4V6"
      />
      <path
        d="M13.4077 11V17"
        stroke="currentColor"
        strokeWidth={strokeWidth || "1.75"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.71973 11V17"
        stroke="currentColor"
        strokeWidth={strokeWidth || "1.75"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  add: ({ className, ...props }: LucideProps) => (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 7V17M7 12H17"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
      />
    </svg>
  ),
  home: ({ className, ...props }: LucideProps) => (
    <svg
      width="25"
      height="24"
      viewBox="0 0 25 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        fill="currentColor"
        d="M21.8521 9.59985C21.8521 9.28158 21.7256 8.97636 21.5006 8.75131C21.2755 8.52626 20.9703 8.39983 20.6521 8.39983C20.3338 8.39983 20.0286 8.52626 19.8035 8.75131C19.5785 8.97636 19.4521 9.28158 19.4521 9.59985H21.8521ZM5.05205 9.59985C5.05205 9.28158 4.92562 8.97636 4.70058 8.75131C4.47553 8.52626 4.17031 8.39983 3.85205 8.39983C3.53379 8.39983 3.22857 8.52626 3.00352 8.75131C2.77848 8.97636 2.65205 9.28158 2.65205 9.59985H5.05205ZM22.2037 12.8483C22.43 13.0669 22.7331 13.1878 23.0477 13.1851C23.3624 13.1824 23.6633 13.0562 23.8858 12.8337C24.1083 12.6112 24.2345 12.3102 24.2373 11.9956C24.24 11.6809 24.119 11.3778 23.9005 11.1515L22.2037 12.8483ZM12.2521 1.19976L13.1005 0.351347C12.8754 0.12638 12.5702 0 12.2521 0C11.9339 0 11.6287 0.12638 11.4037 0.351347L12.2521 1.19976ZM0.603651 11.1515C0.489038 11.2622 0.39762 11.3946 0.334729 11.541C0.271838 11.6874 0.238735 11.8449 0.23735 12.0042C0.235965 12.1635 0.266327 12.3215 0.326665 12.469C0.387002 12.6165 0.476105 12.7505 0.588777 12.8632C0.701448 12.9758 0.83543 13.0649 0.982906 13.1253C1.13038 13.1856 1.2884 13.216 1.44773 13.2146C1.60707 13.2132 1.76453 13.1801 1.91094 13.1172C2.05734 13.0543 2.18975 12.9629 2.30045 12.8483L0.603651 11.1515ZM6.25205 24H18.2521V21.6H6.25205V24ZM21.8521 20.4V9.59985H19.4521V20.4H21.8521ZM5.05205 20.4V9.59985H2.65205V20.4H5.05205ZM23.9005 11.1515L13.1005 0.351347L11.4037 2.04817L22.2037 12.8483L23.9005 11.1515ZM11.4037 0.351347L0.603651 11.1515L2.30045 12.8483L13.1005 2.04817L11.4037 0.351347ZM18.2521 24C19.2068 24 20.1225 23.6207 20.7976 22.9456C21.4728 22.2704 21.8521 21.3548 21.8521 20.4H19.4521C19.4521 20.7182 19.3256 21.0235 19.1006 21.2485C18.8755 21.4735 18.5703 21.6 18.2521 21.6V24ZM6.25205 21.6C5.93379 21.6 5.62857 21.4735 5.40352 21.2485C5.17848 21.0235 5.05205 20.7182 5.05205 20.4H2.65205C2.65205 21.3548 3.03134 22.2704 3.70647 22.9456C4.3816 23.6207 5.29727 24 6.25205 24V21.6Z"
      />
    </svg>
  ),
  user: ({ className, ...props }: LucideProps) => (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        d="M1.42969 20.0001C1.42969 18.5856 1.99159 17.229 2.99178 16.2288C3.99198 15.2287 5.34853 14.6667 6.76302 14.6667H17.4297C18.8442 14.6667 20.2007 15.2287 21.2009 16.2288C22.2011 17.229 22.763 18.5856 22.763 20.0001C22.763 20.7073 22.4821 21.3856 21.982 21.8857C21.4819 22.3858 20.8036 22.6667 20.0964 22.6667H4.09635C3.38911 22.6667 2.71083 22.3858 2.21074 21.8857C1.71064 21.3856 1.42969 20.7073 1.42969 20.0001Z"
      />
      <path
        stroke="currentColor"
        strokeWidth="2"
        d="M12.0962 9.33337C14.3053 9.33337 16.0962 7.54251 16.0962 5.33337C16.0962 3.12424 14.3053 1.33337 12.0962 1.33337C9.88705 1.33337 8.09619 3.12424 8.09619 5.33337C8.09619 7.54251 9.88705 9.33337 12.0962 9.33337Z"
      />
    </svg>
  ),
  notificationBell: ({ className, ...props }: LucideProps) => (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.66667 7.88173V7.00008C4.66667 4.05456 7.05448 1.66675 10 1.66675C12.9455 1.66675 15.3333 4.05456 15.3333 7.00008V7.88173C15.3333 9.79866 15.8874 11.6747 16.9288 13.2842L17.5 14.1667H2.5L3.07116 13.2841C4.1126 11.6747 4.66667 9.79866 4.66667 7.88173Z"
      />
      <path
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.1665 17.4075C9.61184 17.9023 10.3878 17.9023 10.8332 17.4075"
      />
    </svg>
  ),
  referral: ({ className, ...props }: LucideProps) => (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.6076 7.67886V4.10742L17.5002 9.99996L11.6076 15.8925V11.866M11.6076 7.68582C11.0716 7.56419 10.5137 7.49997 9.9409 7.49997C5.79878 7.49997 2.44092 10.8579 2.44092 15C2.44092 15.7229 2.54319 16.4219 2.73406 17.0833C3.63685 13.9547 6.52168 11.6666 9.9409 11.6666C10.5137 11.6666 11.0716 11.7309 11.6076 11.8525"
      />
    </svg>
  ),
  flagcase: ({ className, ...props }: LucideProps) => (
    <svg
      width="20"
      height="17"
      viewBox="0 0 20 17"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        fill="currentColor"
        d="M2.08888 13.8603C2.55862 9.56198 2.70835 6.19597 2.00193 2.14752C1.98805 2.06713 2.05084 1.99359 2.12993 2.00044C7.7686 2.45727 13.7345 4.64789 19.9365 8.09492C20.0446 8.15475 20.0065 8.32427 19.884 8.32925C13.2273 8.59101 7.1135 9.91722 2.28571 13.9713C2.20118 14.0423 2.0768 13.9725 2.08888 13.861V13.8603Z"
      />
      <path
        fill="var(--color-shamiri-text-dark-grey)"
        d="M0.4933 17.0001C0.220973 17.0001 0 16.8968 0 16.7696C0.897121 11.9024 0.992824 6.88006 0 1.6472C0 1.51998 0.220973 1.41675 0.4933 1.41675C0.765626 1.41675 0.986599 1.51998 0.986599 1.6472C1.58883 6.94585 1.53047 11.9617 0.986599 16.7696C0.986599 16.8968 0.765626 17.0001 0.4933 17.0001Z"
      />
      <path
        fill="var(--color-shamiri-text-dark-grey)"
        d="M1.02276 2.06441C1.58762 2.06441 2.04553 1.60228 2.04553 1.0322C2.04553 0.462134 1.58762 0 1.02276 0C0.457906 0 0 0.462134 0 1.0322C0 1.60228 0.457906 2.06441 1.02276 2.06441Z"
      />
    </svg>
  ),
  riskIcon: ({ className, ...props }: LucideProps) => (
    <svg
      width="15"
      height="16"
      viewBox="0 0 15 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M1.37602 12.0434L6.35269 3.00316C6.81381 2.16561 8.18619 2.16561 8.64731 3.00316L13.624 12.0434C14.0277 12.7767 13.4124 13.625 12.4767 13.625H2.52331C1.58764 13.625 0.972319 12.7767 1.37602 12.0434Z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7.5 6.125V8.625"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7.5 11.1372V11.125"
      />
    </svg>
  ),
  issueIcon: ({ className, ...props }: LucideProps) => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 15 15"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <g clipPath="url(#clip0_2223_864)">
        <path d="M7.5 5V7.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d="M7.5 10.0122V10"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M7.5 13.75C10.9518 13.75 13.75 10.9518 13.75 7.5C13.75 4.04822 10.9518 1.25 7.5 1.25C4.04822 1.25 1.25 4.04822 1.25 7.5C1.25 10.9518 4.04822 13.75 7.5 13.75Z"
        />
      </g>
      <defs>
        <clipPath id="clip0_2223_864">
          <rect width="15" height="15" fill="white" />
        </clipPath>
      </defs>
    </svg>
  ),
  upload: ({ className, ...props }: LucideProps) => (
    <svg
      width="17"
      height="16"
      viewBox="0 0 17 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.5 9.33325V13.3333C2.5 14.0697 3.09695 14.6666 3.83333 14.6666H13.1667C13.9031 14.6666 14.5 14.0697 14.5 13.3333V9.33325"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.50033 11.3333V2M8.50033 2L5.16699 5.62964M8.50033 2L11.8337 5.62963"
      />
    </svg>
  ),
  heartHandshake: ({ className, ...props }: LucideProps) => (
    <svg
      width="20"
      height="22"
      viewBox="0 0 20 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M17.0167 4.53019C16.5986 4.08719 16.1018 3.7357 15.5549 3.49586C15.0079 3.25603 14.4214 3.13257 13.8292 3.13257C13.2369 3.13257 12.6505 3.25603 12.1035 3.49586C11.5565 3.7357 11.0597 4.08719 10.6417 4.53019L10 5.21657L9.35835 4.53019C8.94028 4.08719 8.44351 3.7357 7.89653 3.49586C7.34955 3.25603 6.76311 3.13257 6.17084 3.13257C5.57858 3.13257 4.99214 3.25603 4.44516 3.49586C3.89818 3.7357 3.40141 4.08719 2.98334 4.53019C1.21668 6.39573 1.10834 9.54603 3.33334 11.9396L10 18.9793L16.6667 11.9396C18.8917 9.54603 18.7833 6.39573 17.0167 4.53019Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 5.21655L7.39168 7.97966C7.06192 8.33072 6.87689 8.80516 6.87689 9.29962C6.87689 9.79409 7.06192 10.2685 7.39168 10.6196C7.72414 10.9678 8.17343 11.1632 8.64168 11.1632C9.10994 11.1632 9.55923 10.9678 9.89168 10.6196L11.775 8.67484C12.2431 8.18583 12.8749 7.91154 13.5333 7.91154C14.1918 7.91154 14.8236 8.18583 15.2917 8.67484L17.2917 10.7868"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 13.6996L13.3333 11.9397"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 16.3395L10.8333 14.5796"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  calendarDateAppointmentTime: ({ className, ...props }: LucideProps) => (
    <svg
      width="21"
      height="22"
      viewBox="0 0 21 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M6 3H3C1.89543 3 1 3.89543 1 5V8M6 3H14M6 3V1M6 3V5M14 3H17C18.1046 3 19 3.89543 19 5V8H1M14 3V1M14 3V5M1 8V19C1 20.1046 1.89543 21 3 21H8M15 14.25V16L16.25 17.25M20 16C20 18.7614 17.7614 21 15 21C12.2386 21 10 18.7614 10 16C10 13.2386 12.2386 11 15 11C17.7614 11 20 13.2386 20 16Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  paperFileText: ({ className, ...props }: LucideProps) => (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M6 22H18C19.1046 22 20 21.1046 20 20V9.82843C20 9.29799 19.7893 8.78929 19.4142 8.41421L13.5858 2.58579C13.2107 2.21071 12.702 2 12.1716 2H6C4.89543 2 4 2.89543 4 4V20C4 21.1046 4.89543 22 6 22Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 2.5V9H19"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 17H15"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 13H15"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 9H9"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  google: ({ className, ...props }: LucideProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 488 512"
      fill="currentColor"
      {...props}
      className={className}
    >
      <path d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z" />
    </svg>
  ),
  star: ({ className, ...props }: LucideProps) => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
      className={className}
    >
      <path
        fill="currentColor"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.99935 0.666992L10.9666 6.72152H17.3327L12.1824 10.4634L14.1496 16.5179L8.99935 12.7761L3.84907 16.5179L5.8163 10.4634L0.666016 6.72152H7.03212L8.99935 0.666992Z"
      />
    </svg>
  ),
  starRating: ({ className, ...props }: LucideProps) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      {...props}
      className={className}
    >
      <path
        fillRule="evenodd"
        d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z"
        clipRule="evenodd"
      />
    </svg>
  ),
  vshapedHumberger: ({ className, ...props }: LucideProps) => (
    <svg
      {...props}
      className={className}
      width="20"
      height="10"
      viewBox="0 0 20 10"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M1.66699 0.833252H18.3337M5.00033 4.99992H15.0003M9.16699 9.16659H10.8337"
      />
    </svg>
  ),
  waveIcon: ({ className, ...props }: LucideProps) => (
    <svg
      {...props}
      className={className}
      fill="none"
      width="800px"
      height="800px"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g id="Wave_Pulse_1" data-name="Wave Pulse 1">
        <path
          fill="currentColor"
          stroke="currentColor"
          d="M8.974,18h0a1.446,1.446,0,0,1-1.259-.972L5.872,12.883c-.115-.26-.262-.378-.349-.378H2.562a.5.5,0,1,1,0-1H5.523a1.444,1.444,0,0,1,1.263.972l1.839,4.145c.116.261.258.378.349.378h0c.088,0,.229-.113.344-.368L13.7,6.956A1.423,1.423,0,0,1,14.958,6h0a1.449,1.449,0,0,1,1.26.975l1.839,4.151c.11.249.259.379.349.379h3.028a.5.5,0,0,1,0,1H18.41a1.444,1.444,0,0,1-1.263-.975L15.308,7.379c-.116-.261-.259-.378-.35-.379h0c-.088,0-.229.114-.344.368l-4.385,9.676A1.437,1.437,0,0,1,8.974,18Z"
        />
      </g>
    </svg>
  ),
  hubspot: ({ className, ...props }: LucideProps) => (
    <svg
      width={28}
      height={27}
      viewBox="0 0 28 27"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M9.8 21.2333C10.2433 21.8167 10.5 22.54 10.5 23.3333C10.5 25.27 8.93667 26.8333 7 26.8333C5.06333 26.8333 3.5 25.27 3.5 23.3333C3.5 21.3967 5.06333 19.8333 7 19.8333C7.51333 19.8333 7.99167 19.9383 8.435 20.1367L10.08 18.0717C9.56325 17.4925 9.18121 16.8061 8.96133 16.0618C8.74146 15.3174 8.68921 14.5336 8.80833 13.7667L6.44 12.9733C6.03195 13.6098 5.42861 14.0968 4.72041 14.3615C4.01221 14.6261 3.23731 14.6541 2.51188 14.4412C1.78645 14.2283 1.14956 13.786 0.696695 13.1806C0.24383 12.5752 -0.000616332 11.8394 1.16703e-06 11.0833C1.16703e-06 9.14667 1.56333 7.58333 3.5 7.58333C5.43667 7.58333 7 9.14667 7 11.0833C7 11.165 7 11.2467 6.98833 11.3283L9.35667 12.1217C9.732 11.4116 10.2663 10.7978 10.918 10.3283C11.5696 9.85882 12.321 9.54625 13.1133 9.415V6.895C12.365 6.69533 11.7033 6.25448 11.2309 5.64072C10.7584 5.02696 10.5015 4.27454 10.5 3.5C10.5 1.56333 12.0633 0 14 0C15.9367 0 17.5 1.56333 17.5 3.5C17.5 5.13333 16.38 6.49833 14.875 6.895V9.415C16.5083 9.68333 17.885 10.71 18.6317 12.1217L21 11.3283V11.0833C21 9.14667 22.5633 7.58333 24.5 7.58333C26.4367 7.58333 28 9.14667 28 11.0833C28 13.02 26.4367 14.5833 24.5 14.5833C23.2633 14.5833 22.19 13.9417 21.56 12.985L19.1917 13.7783C19.312 14.5453 19.2603 15.3294 19.0403 16.074C18.8204 16.8185 18.4377 17.5048 17.92 18.0833L19.565 20.1483C20.0083 19.9383 20.4867 19.8333 21 19.8333C22.9367 19.8333 24.5 21.3967 24.5 23.3333C24.5 25.27 22.9367 26.8333 21 26.8333C19.0633 26.8333 17.5 25.27 17.5 23.3333C17.5 22.54 17.7567 21.8167 18.2 21.2333L16.555 19.1683C14.98 20.0433 13.0433 20.055 11.4567 19.1683L9.8 21.2333Z"
        fill="currentColor"
      />
    </svg>
  ),
  wallet: ({ className, ...props }: LucideProps) => (
    <svg
      width={28}
      height={28}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M23.3333 11.3337V7.33365C23.3333 5.8609 22.2887 4.66699 21 4.66699H4.66665C3.37798 4.66699 2.33331 5.8609 2.33331 7.33365V20.667C2.33331 22.1398 3.37798 23.3337 4.66665 23.3337H21C22.2887 23.3337 23.3333 22.1398 23.3333 20.667V16.667M25.6666 11.3337H18.6666C17.3779 11.3337 16.3333 12.5275 16.3333 14.0003C16.3333 15.4731 17.3779 16.667 18.6666 16.667H25.6666V11.3337Z"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  crossCircleFilled: ({ className, ...props }: LucideProps) => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.00033 0.666992C4.39199 0.666992 0.666992 4.39199 0.666992 9.00033C0.666992 13.6087 4.39199 17.3337 9.00033 17.3337C13.6087 17.3337 17.3337 13.6087 17.3337 9.00033C17.3337 4.39199 13.6087 0.666992 9.00033 0.666992ZM12.5837 12.5837C12.2587 12.9087 11.7337 12.9087 11.4087 12.5837L9.00033 10.1753L6.59199 12.5837C6.26699 12.9087 5.74199 12.9087 5.41699 12.5837C5.09199 12.2587 5.09199 11.7337 5.41699 11.4087L7.82533 9.00033L5.41699 6.59199C5.09199 6.26699 5.09199 5.74199 5.41699 5.41699C5.74199 5.09199 6.26699 5.09199 6.59199 5.41699L9.00033 7.82533L11.4087 5.41699C11.7337 5.09199 12.2587 5.09199 12.5837 5.41699C12.9087 5.74199 12.9087 6.26699 12.5837 6.59199L10.1753 9.00033L12.5837 11.4087C12.9003 11.7253 12.9003 12.2587 12.5837 12.5837Z"
        fill="currentColor"
      />
    </svg>
  ),
  checkCircle: ({ className, ...props }: LucideProps) => (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.0003 1.66699C5.40033 1.66699 1.66699 5.40033 1.66699 10.0003C1.66699 14.6003 5.40033 18.3337 10.0003 18.3337C14.6003 18.3337 18.3337 14.6003 18.3337 10.0003C18.3337 5.40033 14.6003 1.66699 10.0003 1.66699ZM10.0003 16.667C6.32533 16.667 3.33366 13.6753 3.33366 10.0003C3.33366 6.32533 6.32533 3.33366 10.0003 3.33366C13.6753 3.33366 16.667 6.32533 16.667 10.0003C16.667 13.6753 13.6753 16.667 10.0003 16.667ZM13.2337 6.90866L8.33366 11.8087L6.76699 10.242C6.44199 9.91699 5.91699 9.91699 5.59199 10.242C5.26699 10.567 5.26699 11.092 5.59199 11.417L7.75033 13.5753C8.07533 13.9003 8.60033 13.9003 8.92533 13.5753L14.417 8.08366C14.742 7.75866 14.742 7.23366 14.417 6.90866C14.092 6.58366 13.5587 6.58366 13.2337 6.90866Z"
        fill="currentColor"
      />
    </svg>
  ),
};
