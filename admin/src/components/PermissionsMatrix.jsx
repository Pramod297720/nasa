import React, { useMemo, useState, useEffect, useCallback } from "react";
import { Checkbox } from "@/components/ui/checkbox";

// permissions: array of permission objects or codes, e.g. { id, code: 'brand_read', description }
// entities: optional array of entity names to show as rows. If not provided, will be derived from permissions.
// onChange: (permissionCode, checked, entity, action) => void
const ACTIONS = ["create", "read", "update", "delete"];

const ACTION_ALIASES = {
  edit: "update",
  modify: "update",
  del: "delete",
  remove: "delete",
  add: "create",
};

const parsePermissionCode = (code) => {
  // Normalize separators to underscores and lowercase
  if (!code || typeof code !== "string") return null;
  const normalized = code.replace(/[^a-z0-9]+/gi, "_").toLowerCase();
  const parts = normalized.split("_").filter(Boolean);
  if (parts.length < 2) return null;

  // prefer last part as action when it matches known actions or aliases
  let last = parts[parts.length - 1];
  const first = parts[0];
  if (ACTION_ALIASES[last]) last = ACTION_ALIASES[last];
  if (ACTION_ALIASES[first]) {
    const mapped = ACTION_ALIASES[first];
    return { entity: parts.slice(1).join("_"), action: mapped };
  }

  if (ACTIONS.includes(last)) {
    return { entity: parts.slice(0, -1).join("_"), action: last };
  }
  if (ACTIONS.includes(first)) {
    return { entity: parts.slice(1).join("_"), action: first };
  }

  const action = ACTION_ALIASES[last] || last;
  return { entity: parts.slice(0, -1).join("_"), action };
};

const PermissionsMatrix = ({
  permissions = [],
  entities: providedEntities,
  onChange = () => {},
  allowedPermissions = [], // array of permission codes that are allowed for the current group
}) => {
  const buildMatrix = useMemo(() => {
    const map = {};
    permissions.forEach((p) => {
      const code = typeof p === "string" ? p : p.code || p.name || "";
      const parsed = parsePermissionCode(code);
      if (!parsed) return;
      const entityKey = parsed.entity || "unknown";
      const action = parsed.action || "read";
      if (!map[entityKey]) {
        map[entityKey] = {
          create: false,
          read: false,
          update: false,
          delete: false,
          details: [],
          _codeMap: {},
        };
      }
      // initialize checked state based on allowedPermissions
      map[entityKey][action] = (allowedPermissions || []).includes(code);
      map[entityKey].details.push({ code, raw: p });
      if (!map[entityKey]._codeMap[action])
        map[entityKey]._codeMap[action] = code;
    });

    if (providedEntities && Array.isArray(providedEntities)) {
      providedEntities.forEach((e) => {
        if (!map[e])
          map[e] = {
            create: false,
            read: false,
            update: false,
            delete: false,
            details: [],
            _codeMap: {},
          };
      });
    }

    return map;
  }, [permissions, providedEntities, allowedPermissions]);

  const [localMatrix, setLocalMatrix] = useState(buildMatrix);

  // When buildMatrix changes (including when allowedPermissions changes), reset localMatrix
  useEffect(() => {
    setLocalMatrix(buildMatrix);
  }, [buildMatrix]);

  const handleCheckboxChange = useCallback(
    (entity, action, state) => {
      const newChecked = !!state;
      setLocalMatrix((prev) => ({
        ...prev,
        [entity]: { ...prev[entity], [action]: newChecked },
      }));
      const code =
        buildMatrix?.[entity]?._codeMap?.[action] || `${entity}_${action}`;
      try {
        onChange(code, newChecked, entity, action);
      } catch (err) {
        // log but don't crash the UI
        // eslint-disable-next-line no-console
        console.error("PermissionsMatrix onChange error", err);
      }
    },
    [buildMatrix, onChange]
  );

  const rows = useMemo(() => Object.keys(localMatrix).sort(), [localMatrix]);

  return (
    <div className="overflow-auto bg-white rounded shadow">
      <table className="min-w-full table-auto text-sm">
        <thead>
          <tr className="bg-gray-50">
            <th className="px-4 py-2 text-left">Entity</th>
            {ACTIONS.map((a) => (
              <th key={a} className="px-4 py-2 text-center">
                {a.charAt(0).toUpperCase() + a.slice(1)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td
                colSpan={1 + ACTIONS.length}
                className="px-4 py-6 text-center text-gray-500"
              >
                No permissions available
              </td>
            </tr>
          )}
          {rows.map((entity) => (
            <tr key={entity} className="border-t">
              <td className="px-4 py-3">{entity}</td>
              {ACTIONS.map((action) => {
                const checked = !!localMatrix[entity][action];
                return (
                  <td key={action} className="px-4 py-3 text-center">
                    <div className="inline-flex items-center justify-center w-8 h-8">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(state) =>
                          handleCheckboxChange(entity, action, state)
                        }
                        className="w-6 h-6 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                      />
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PermissionsMatrix;
