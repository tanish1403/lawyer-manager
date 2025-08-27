"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChevronDown } from "lucide-react";

interface Permission {
  resource: string;
  actions: string[];
}

interface Role {
  id: string;
  name: string;
  description?: string;
  permissions: Record<string, string[]>;
}

export function RoleManager() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [newRole, setNewRole] = useState({
    name: "",
    description: "",
    permissions: {} as Record<string, string[]>,
  });
  const availablePermissions: Permission[] = [
    {
      resource: "case",
      actions: ["create", "read", "update", "delete", "list"],
    },
    {
      resource: "client",
      actions: ["create", "read", "update", "delete", "list"],
    },
    {
      resource: "document",
      actions: ["create", "read", "update", "delete", "list"],
    },
    { resource: "organization", actions: ["update", "delete"] },
    { resource: "member", actions: ["create", "update", "delete"] },
    { resource: "invitation", actions: ["create", "cancel"] },
  ];

  // Fetch roles
  useEffect(() => {
    async function fetchRoles() {
      try {
        const response = await fetch("/api/roles");
        if (response.ok) {
          const data = await response.json();
          setRoles(data);
        }
      } catch (error) {
        console.error("Error fetching roles:", error);
      }
    }
    fetchRoles();
  }, []);

  // Handle permission checkbox toggle
  const togglePermission = (resource: string, action: string) => {
    setNewRole((prev) => {
      const updatedPermissions = { ...prev.permissions };

      if (!updatedPermissions[resource]) {
        updatedPermissions[resource] = [];
      }

      if (updatedPermissions[resource].includes(action)) {
        updatedPermissions[resource] = updatedPermissions[resource].filter(
          (a) => a !== action
        );
      } else {
        updatedPermissions[resource].push(action);
      }

      // Clean up empty arrays
      if (updatedPermissions[resource].length === 0) {
        delete updatedPermissions[resource];
      }

      return {
        ...prev,
        permissions: updatedPermissions,
      };
    });
  };

  // Create new role
  const handleCreateRole = async () => {
    try {
      const response = await fetch("/api/roles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newRole),
      });

      if (response.ok) {
        const createdRole = await response.json();
        setRoles((prev) => [...prev, createdRole]);
        setNewRole({
          name: "",
          description: "",
          permissions: {},
        });
      }
    } catch (error) {
      console.error("Error creating role:", error);
    }
  };

  // Delete role
  const handleDeleteRole = async (roleId: string) => {
    if (!confirm("Are you sure you want to delete this role?")) return;

    try {
      const response = await fetch(`/api/roles/${roleId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setRoles((prev) => prev.filter((role) => role.id !== roleId));
      }
    } catch (error) {
      console.error("Error deleting role:", error);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Create New Role</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-sm">
                  Role Name
                </Label>
                <Input
                  id="name"
                  value={newRole.name}
                  onChange={(e) =>
                    setNewRole((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Enter role name"
                  className="h-9"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-sm">
                  Description
                </Label>
                <Input
                  id="description"
                  value={newRole.description}
                  onChange={(e) =>
                    setNewRole((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Brief description"
                  className="h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <Label className="text-sm">Permissions</Label>
              <ScrollArea className="h-[280px] rounded-md border">
                <div className="p-3 space-y-2">
                  {availablePermissions.map((permission) => (
                    <Collapsible
                      key={permission.resource}
                      className="border rounded-md"
                    >
                      <CollapsibleTrigger className="flex items-center justify-between w-full p-2 hover:bg-muted/50 rounded-t-md">
                        <span className="font-medium capitalize text-sm">
                          {permission.resource}
                        </span>
                        <ChevronDown className="h-4 w-4" />
                      </CollapsibleTrigger>
                      <CollapsibleContent className="p-2 pt-0 border-t">
                        <div className="grid grid-cols-3 gap-1 py-1">
                          {permission.actions.map((action) => (
                            <div
                              key={`${permission.resource}-${action}`}
                              className="flex items-center space-x-2"
                            >
                              <Checkbox
                                id={`${permission.resource}-${action}`}
                                checked={
                                  newRole.permissions[
                                    permission.resource
                                  ]?.includes(action) || false
                                }
                                onCheckedChange={() =>
                                  togglePermission(permission.resource, action)
                                }
                                className="h-4 w-4"
                              />
                              <Label
                                htmlFor={`${permission.resource}-${action}`}
                                className="text-sm font-normal"
                              >
                                {action}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </div>
              </ScrollArea>
            </div>

            <div className="pt-1">
              <Button onClick={handleCreateRole} size="sm">
                Create Role
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Existing Roles</h2>
        <Accordion type="multiple" className="space-y-2">
          {roles.map((role) => (
            <AccordionItem
              key={role.id}
              value={role.id}
              className="border rounded-md shadow-sm"
            >
              <div className="flex items-center px-4 justify-between">
                <AccordionTrigger className="flex-1 py-3">
                  <div className="flex items-center space-x-2 text-left">
                    <span className="font-medium">{role.name}</span>
                    {role.description && (
                      <span className="text-sm text-muted-foreground max-w-[200px] truncate">
                        — {role.description}
                      </span>
                    )}
                  </div>
                </AccordionTrigger>
                <div onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteRole(role.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
              <AccordionContent className="px-4 pb-3">
                <div className="space-y-2">
                  <div className="text-sm text-muted-foreground">
                    {role.description}
                  </div>
                  <div className="pt-1">
                    <h4 className="text-sm font-medium mb-2">Permissions</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.entries(role.permissions || {}).map(
                        ([resource, actions]) => (
                          <div
                            key={`${role.id}-${resource}`}
                            className="border rounded p-2 bg-muted/30"
                          >
                            <span className="font-medium capitalize text-sm">
                              {resource}:
                            </span>{" "}
                            <div className="flex flex-wrap gap-1 mt-1">
                              {actions.map((action) => (
                                <Badge
                                  key={`${resource}-${action}`}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {action}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
}
