import createTheme, { ThemeOptions } from "@mui/material/styles/createTheme";

import archivo from "../../assets/fonts/archivo-latin-variable.woff2";
import { easeOut, fontFamily, ink, lamp, runningLight } from "./tokens";

const display = {
  fontFamily: fontFamily.display,
  fontWeight: 800,
  letterSpacing: "-0.01em",
};

export const themeOptions: ThemeOptions = {
  palette: {
    mode: "dark",
    primary: {
      main: lamp.go,
      contrastText: ink.ground,
    },
    secondary: {
      main: lamp.standby,
      contrastText: ink.ground,
    },
    warning: { main: lamp.standby },
    error: { main: lamp.stop },
    success: { main: lamp.go },
    info: { main: runningLight },
    background: {
      default: ink.ground,
      paper: ink.raised,
    },
    text: {
      primary: ink.text,
      secondary: ink.textSecondary,
      disabled: ink.textMuted,
    },
    divider: ink.rule,
    action: {
      hover: "rgba(232, 236, 243, 0.06)",
      selected: "rgba(232, 236, 243, 0.1)",
    },
  },
  shape: {
    borderRadius: 6,
  },
  typography: {
    fontFamily: fontFamily.ui,
    h1: { ...display, fontSize: "2.25rem", lineHeight: 1.15 },
    h2: { ...display, fontSize: "2rem", lineHeight: 1.15 },
    h3: { ...display, fontSize: "1.75rem", lineHeight: 1.2 },
    h4: { ...display, fontSize: "1.5rem", lineHeight: 1.2 },
    h5: { fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.3 },
    h6: { fontSize: "1.0625rem", fontWeight: 600, lineHeight: 1.35 },
    body1: { fontSize: "0.9375rem", lineHeight: 1.5 },
    body2: { fontSize: "0.8125rem", lineHeight: 1.45 },
    caption: { fontSize: "0.75rem", lineHeight: 1.4 },
    button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
    overline: {
      fontSize: "0.6875rem",
      fontWeight: 700,
      letterSpacing: "0.08em",
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: `
        @font-face {
          font-family: "Archivo";
          font-style: normal;
          font-weight: 100 900;
          font-display: swap;
          src: url(${archivo}) format("woff2");
        }
        html { background: ${ink.ground}; }
        body { caret-color: ${runningLight}; }
        ::selection { background: rgba(143, 176, 255, 0.32); color: ${ink.text}; }
        :focus-visible { outline: 2px solid ${runningLight}; outline-offset: 2px; }
        a { text-underline-offset: 0.2em; }
      `,
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: ink.raised,
          border: `1px solid ${ink.rule}`,
        },
      },
    },
    MuiButtonBase: {
      defaultProps: {
        disableRipple: true,
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          transition: `background-color 150ms ${easeOut}, border-color 150ms ${easeOut}`,
        },
        outlined: {
          borderColor: ink.ruleStrong,
          color: ink.text,
          "&:hover": {
            borderColor: ink.textMuted,
            backgroundColor: "rgba(232, 236, 243, 0.06)",
          },
        },
        containedPrimary: {
          "&:hover": { backgroundColor: lamp.goHover },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: 6 },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: {
          padding: 8,
          "& .MuiSwitch-track": {
            borderRadius: 22 / 2,
          },
          "& .MuiSwitch-thumb": {
            boxShadow: "none",
            width: 16,
            height: 16,
            margin: 2,
          },
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          margin: "2px 8px",
          borderRadius: 6,
          "&.Mui-selected": { backgroundColor: ink.raisedHigh },
          "&.Mui-selected:hover": { backgroundColor: ink.raisedHigh },
        },
        dense: {
          borderRadius: 6,
        },
      },
    },
    MuiMenu: {
      defaultProps: {
        transitionDuration: 120,
      },
      styleOverrides: {
        paper: {
          minWidth: 200,
          borderRadius: 8,
          backgroundColor: ink.raisedHigh,
          border: `1px solid ${ink.ruleStrong}`,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
        },
        list: {
          padding: 4,
          "& .MuiDivider-root": {
            margin: "4px 6px",
            borderColor: ink.ruleStrong,
          },
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          minHeight: 32,
          padding: "6px 10px",
          borderRadius: 5,
          fontSize: "0.875rem",
          lineHeight: 1.4,
          color: ink.text,
          transition: `background-color 120ms ${easeOut}`,
          "&:hover": { backgroundColor: "rgba(232, 236, 243, 0.08)" },
          // Keyboard focus reads like hover, the ring is for page controls
          "&.Mui-focusVisible": {
            backgroundColor: "rgba(232, 236, 243, 0.08)",
            outline: "none",
          },
          "&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible":
            { backgroundColor: "rgba(232, 236, 243, 0.12)" },
          "&.Mui-disabled": { opacity: 1, color: ink.textMuted },
          "& .MuiListItemIcon-root": {
            minWidth: 28,
            color: ink.textSecondary,
          },
          "& .MuiSvgIcon-root": { fontSize: "1.125rem" },
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          backgroundColor: ink.raisedHigh,
          border: `1px solid ${ink.ruleStrong}`,
        },
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        paper: {
          backgroundColor: ink.raisedHigh,
          border: `1px solid ${ink.ruleStrong}`,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: ink.raised,
          border: `1px solid ${ink.ruleStrong}`,
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.55)",
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: ink.raisedHigh,
          color: ink.text,
          border: `1px solid ${ink.ruleStrong}`,
          fontSize: "0.75rem",
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: ink.raised,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: ink.ruleStrong },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: ink.textMuted,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 6 },
      },
    },
    MuiSnackbarContent: {
      styleOverrides: {
        root: {
          minWidth: "192px !important",
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: { borderColor: ink.rule },
      },
    },
  },
};

export const theme = createTheme(themeOptions);
