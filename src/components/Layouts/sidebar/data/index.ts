import * as Icons from "../icons";

export const NAV_DATA = [
  {
    label: "MAIN MENU",
    items: [
      {
        title: "Dashboard",
        icon: Icons.HomeIcon,
        items: [
          {
            title: "Dashboard",
            url: "/",
          },
        ],
      },
      {
        title: "Management",
        icon: Icons.Table,
        items: [
          {
            title: "Students",
            url: "/management/students",
          },
          {
            title: "Teachers",
            url: "/management/teachers",
          },
          {
            title: "Classes",
            url: "/management/classes",
          },
          {
            title: "Sessions",
            url: "/management/sessions",
          },
        ],
      },
    ],
  },
];
