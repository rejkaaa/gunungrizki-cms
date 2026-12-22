import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type UserRole = "ADMIN" | "EDITOR";

export type ManagedUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  _count: { posts: number };
};

type UserMutationResponse = Omit<ManagedUser, "_count">;

export type CreateUserPayload = {
  name: string;
  username: string;
  email: string;
  role: UserRole;
  password: string;
};

export type UpdateUserPayload = {
  id: string;
  name?: string;
  username?: string;
  role?: UserRole;
  isActive?: boolean;
};

export function useUsers() {
  return useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const response = await api.get<ManagedUser[]>("/users");
      return response.data;
    },
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateUserPayload) => {
      const response = await api.post<UserMutationResponse>("/users", payload);
      return response.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateUserPayload) => {
      const response = await api.patch<UserMutationResponse>(`/users/${id}`, payload);
      return response.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useResetUserPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { id: string; newPassword: string }) =>
      api.patch(`/users/${input.id}/password`, {
        newPassword: input.newPassword,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
}
