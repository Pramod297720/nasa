import permissionService from "@/services/permissionService";
import groupService from "@/services/groupService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import React, { useCallback, useState } from "react";
import PermissionsMatrix from "@/components/PermissionsMatrix";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const Groups = () => {
  const {
    data: permissions,
    isLoading: permissionsLoading,
    isError: permissionsError,
  } = useQuery({
    queryKey: ["permissions"],
    queryFn: async () => {
      const response = await permissionService.getPermissions();
      return response.data;
    },
  });

  // Groups list + CRUD
  const queryClient = useQueryClient();
  const { data: groupsResp, isLoading: groupsLoading } = useQuery({
    queryKey: ["groups"],
    queryFn: async () => {
      const response = await groupService.getGroups();
      return response.data; // returns {groups: Array, pagination: {}}
    },
  });
  const groups = (groupsResp && (groupsResp.groups || [])) || [];

  const createGroupMutation = useMutation({
    mutationFn: (data) => groupService.createGroup(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries(["groups"]);
      const name = res?.data?.name ?? res?.name ?? "Group";
      toast.success(`${name} created`);
    },
    onError: (err) => {
      toast.error("Failed to create group");
    },
  });
  const updateGroupMutation = useMutation({
    mutationFn: ({ id, data }) => groupService.updateGroup(id, data),
    onSuccess: (res) => {
      queryClient.invalidateQueries(["groups"]);
    },
    onError: (err) => {
      toast.error("Failed to update group");
    },
  });
  const deleteGroupMutation = useMutation({
    mutationFn: ({ id, type }) => groupService.deleteGroup(id, type),
    onSuccess: (res) => {
      queryClient.invalidateQueries(["groups"]);
      toast.success("Group deleted");
      // if deleted group was selected, clear selection
      if (selectedGroup && selectedGroup.id === (res?.data?.id || res?.id)) {
        setSelectedGroup(null);
        setPendingPermissions(new Set());
      }
    },
    onError: (err) => {
      toast.error("Failed to delete group");
    },
  });

  const [editingGroup, setEditingGroup] = useState(null);
  const [groupName, setGroupName] = useState("");
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [pendingPermissions, setPendingPermissions] = useState(new Set());
  const [selectedName, setSelectedName] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("active");
  const [searchTerm, setSearchTerm] = useState("");

  // startEdit removed - combined into the Manage/select flow below

  const filteredGroups = (groups || []).filter((g) =>
    (g.name || "").toLowerCase().includes((searchTerm || "").toLowerCase())
  );

  const selectGroup = (g) => {
    setSelectedGroup(g);
    // fetch fresh group details and normalize response
    (async () => {
      try {
        const resp = await groupService.getGroup(g.id);
        const gd = resp?.data || resp || null;
        // gd.permissions expected to be array of permission codes or objects
        const codes = (gd?.permissions || []).map((p) =>
          typeof p === "string" ? p : p.code || p.name
        );
        // populate name and status for the edit form
        setSelectedName(gd?.name || g.name || "");
        setSelectedStatus(gd?.status || g.status || "active");
        setPendingPermissions(new Set(codes));
        // eslint-disable-next-line no-console
        console.debug(
          "selectGroup: permissions list size:",
          permissions?.length,
          "group permissions:",
          codes.length,
          codes
        );
      } catch (err) {
        console.error("Failed to fetch group details", err);
        toast.error("Failed to load group details");
        setPendingPermissions(new Set());
      }
    })();
  };

  const clearSelectedGroup = () => setSelectedGroup(null);

  const cancelManage = () => {
    setSelectedGroup(null);
    setPendingPermissions(new Set());
    setEditingGroup(null);
    setGroupName("");
    setSelectedName("");
    setSelectedStatus("active");
  };

  // now receives (permissionCode, checked, entity, action)
  const handlePermissionChange = useCallback(
    (permissionCode, checked, entity, action) => {
      if (!selectedGroup && !editingGroup) {
        console.warn(
          "No group selected and not in create mode - cannot change permissions"
        );
        return;
      }
      // Placeholder: send update to backend to add/remove permission for this group
      // Example payload: { permission: 'brand_read', allow: true }
      // permissionService.updateGroupPermission(selectedGroup.id, { permission: permissionCode, allow: checked })
      // update pendingPermissions set
      setPendingPermissions((prev) => {
        const next = new Set(prev);
        if (checked) next.add(permissionCode);
        else next.delete(permissionCode);
        return next;
      });
      console.log("permission change (pending):", {
        groupId: selectedGroup ? selectedGroup.id : null,
        creating: !!editingGroup,
        permissionCode,
        checked,
        entity,
        action,
      });
    },
    [selectedGroup, editingGroup]
  );

  // Persist group (name/status/permissions) to backend and deselect the group
  const updatePermissions = async () => {
    try {
      const payload = {
        name: selectedName || groupName || selectedGroup?.name,
        status: selectedStatus || selectedGroup?.status || "active",
        permissions: Array.from(pendingPermissions),
      };

      if (editingGroup) {
        // create flow
        const created = await createGroupMutation.mutateAsync(payload);
        toast.success("Group created");
        const newGroup = created?.data || created?.group || created;
        if (newGroup) {
          // select the created group for further edits if needed
          selectGroup(newGroup);
        }
      } else if (selectedGroup) {
        await updateGroupMutation.mutateAsync({
          id: selectedGroup.id,
          data: payload,
        });
        toast.success("Group updated");
        setSelectedGroup(null);
      }

      // reset local form state
      setPendingPermissions(new Set());
      setEditingGroup(null);
      setGroupName("");
      setSelectedName("");
      setSelectedStatus("active");
    } catch (err) {
      console.error("Failed to update permissions", err);
      toast.error("Failed to update permissions");
    }
  };

  if (permissionsLoading)
    return <div className="p-4">Loading permissions...</div>;
  if (permissionsError)
    return <div className="p-4 text-red-600">Failed to load permissions</div>;

  const headerRight = (() => {
    if (selectedGroup) {
      return (
        <div className="text-sm">
          Managing:{" "}
          <span className="font-medium ml-1">{selectedGroup.name}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={clearSelectedGroup}
            className="ml-3"
          >
            Clear
          </Button>
        </div>
      );
    }
    if (editingGroup) {
      return (
        <div className="text-sm">
          Creating new group
          <Button
            size="sm"
            variant="ghost"
            onClick={cancelManage}
            className="ml-3"
          >
            Cancel
          </Button>
        </div>
      );
    }
    return (
      <div className="text-sm text-gray-500">
        Select a group to manage its permissions
      </div>
    );
  })();

  return (
    <div className="p-4">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Groups & Permissions</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-1 p-4 bg-white rounded shadow space-y-4">
          <div>
            <h3 className="font-medium mb-2">Groups</h3>

            {/* Search bar */}
            <Input
              placeholder="Search groups"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="mb-3"
            />
          </div>
          {/* add create button here */}
          <div>
            <Button
              className="mb-4 w-full"
              onClick={() => {
                // prepare create mode
                setEditingGroup({});
                setSelectedGroup(null);
                setSelectedName("");
                setSelectedStatus("active");
                setPendingPermissions(new Set());
              }}
              variant="outline"
            >
              Create Group
            </Button>
            {groupsLoading && <div>Loading groups...</div>}
            {!groupsLoading && filteredGroups.length === 0 && (
              <div className="p-4 text-center text-gray-600">
                No groups found. Create one to see its permissions.
              </div>
            )}
            {!groupsLoading && filteredGroups.length > 0 && (
              <ul className="space-y-2">
                {filteredGroups.map((g) => {
                  const isSelected = selectedGroup && selectedGroup.id === g.id;
                  return (
                    <li
                      key={g.id}
                      className={`border rounded ${isSelected ? "bg-sky-50 border-sky-300" : ""}`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            // open manage for this group
                            setEditingGroup(null);
                            selectGroup(g);
                          }}
                          className="flex-1 text-left p-2 w-full cursor-pointer hover:bg-slate-50 rounded-l"
                        >
                          {g.name}
                        </button>
                        <div className="flex items-center gap-2 p-2">
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingGroup(null);
                              selectGroup(g);
                            }}
                            variant="outline"
                          >
                            Manage
                          </Button>
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                className="inline-flex items-center px-3 py-1 rounded bg-red-600 text-white text-sm hover:bg-red-700"
                                title="Delete Options"
                              >
                                Delete
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-40 p-1">
                              <div className="space-y-1">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    // if this group is currently selected, clear selection immediately
                                    if (
                                      selectedGroup &&
                                      selectedGroup.id === g.id
                                    ) {
                                      cancelManage();
                                    }
                                    deleteGroupMutation.mutate({
                                      id: g.id,
                                      type: "soft",
                                    });
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm text-orange-600 hover:bg-orange-50 rounded transition-colors"
                                >
                                  Make Inactive
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    // if this group is currently selected, clear selection immediately
                                    if (
                                      selectedGroup &&
                                      selectedGroup.id === g.id
                                    ) {
                                      cancelManage();
                                    }
                                    deleteGroupMutation.mutate({
                                      id: g.id,
                                      type: "hard",
                                    });
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded transition-colors"
                                >
                                  Delete Permanently
                                </button>
                              </div>
                            </PopoverContent>
                          </Popover>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="md:col-span-2 p-4 bg-white rounded shadow">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium">Permissions</h3>
            {headerRight}
          </div>

          {selectedGroup || editingGroup ? (
            <div>
              <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Name"
                    value={selectedName}
                    onChange={(e) => setSelectedName(e.target.value)}
                    placeholder="Group name"
                  />
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="border rounded p-2"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <PermissionsMatrix
                    permissions={permissions || []}
                    allowedPermissions={Array.from(pendingPermissions)}
                    onChange={handlePermissionChange}
                  />
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="ghost" onClick={cancelManage}>
                    Cancel
                  </Button>
                  <Button onClick={updatePermissions}>
                    {editingGroup ? "Create" : "Update"}
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              Select a group from the list to view and edit permissions.
            </div>
          )}
        </div>
      </div>
      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
};

export default Groups;
