import React from "react";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { useSelector } from "react-redux";

import { RootState } from "../../app/store";
import { useCues } from "../session/CueProvider";
import { easeOut, fontFamily, ink, lamp } from "../../../renderer/app/tokens";

/** The cue list's GO: fires whatever is on standby */
export function GoButton({ showCaption }: { showCaption: boolean }) {
  const standby = useSelector((state: RootState) => state.cueing.standby);
  const { goStandby } = useCues();

  const label = standby ? `GO ${standby.number}` : "GO";
  const caption = standby ? standby.title : "No standby";

  return (
    <Box sx={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 0.5 }}>
      <Button
        variant="contained"
        color="primary"
        disabled={!standby}
        onClick={goStandby}
        aria-label={standby ? `GO ${standby.number}, ${standby.title}` : "GO, no standby"}
        title={standby ? `${standby.number} ${standby.title}` : undefined}
        sx={{
          height: 64,
          minWidth: 176,
          width: "100%",
          borderRadius: "8px",
          fontFamily: fontFamily.display,
          fontWeight: 800,
          fontSize: 26,
          letterSpacing: "0.02em",
          lineHeight: 1,
          bgcolor: lamp.go,
          color: ink.ground,
          transition: `background-color 150ms ${easeOut}, color 150ms ${easeOut}`,
          "&:hover": { bgcolor: lamp.goHover },
          // MUI's disabled opacity would sink the label below 4.5:1
          "&.Mui-disabled": {
            bgcolor: lamp.off,
            color: ink.textSecondary,
          },
        }}
      >
        {label}
      </Button>
      {showCaption && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
          <Box
            component="span"
            sx={{
              flexGrow: 1,
              minWidth: 0,
              fontSize: 12,
              lineHeight: "18px",
              color: ink.textSecondary,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {caption}
          </Box>
          <Box
            component="kbd"
            aria-hidden
            sx={{
              flexShrink: 0,
              px: 0.75,
              fontFamily: "inherit",
              fontSize: 11,
              lineHeight: "16px",
              color: ink.textSecondary,
              bgcolor: ink.raised,
              border: `1px solid ${ink.ruleStrong}`,
              borderRadius: "4px",
            }}
          >
            Space
          </Box>
        </Box>
      )}
    </Box>
  );
}
