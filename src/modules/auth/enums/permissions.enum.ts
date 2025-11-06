/**
 * System permissions enum
 * Define granular permissions for the application based on business rules
 */
export enum PermissionEnum {
  // ========== EVENT PERMISSIONS ==========
  /** View all public/approved events (available to all authenticated users) */
  VIEW_EVENTS = 'VIEW_EVENTS',

  /** Create new events (ORGANIZER only) */
  CREATE_EVENT = 'CREATE_EVENT',

  /** Update own events (ORGANIZER for own events, ADMIN for all) */
  UPDATE_EVENT = 'UPDATE_EVENT',

  /** Delete events (ORGANIZER for own events without purchases, ADMIN for all) */
  DELETE_EVENT = 'DELETE_EVENT',

  /** View pending events waiting for approval (ADMIN only) */
  VIEW_PENDING_EVENTS = 'VIEW_PENDING_EVENTS',

  /** Approve or reject events (ADMIN only) */
  APPROVE_EVENT = 'APPROVE_EVENT',

  /** Change event status (ORGANIZER for own events, ADMIN for all) */
  CHANGE_EVENT_STATUS = 'CHANGE_EVENT_STATUS',

  // ========== TICKET TYPE PERMISSIONS ==========
  /** Manage ticket types for events (ORGANIZER for own events, ADMIN for all) */
  MANAGE_TICKET_TYPES = 'MANAGE_TICKET_TYPES',

  // ========== TICKET VALIDATION PERMISSIONS ==========
  /** Validate tickets at event entrance (STAFF, ORGANIZER, ADMIN) */
  VALIDATE_TICKET = 'VALIDATE_TICKET',

  /** Update ticket status (BUYER for own tickets, ORGANIZER for event tickets, ADMIN for all) */
  UPDATE_TICKET_STATUS = 'UPDATE_TICKET_STATUS',

  // ========== VENUE PERMISSIONS ==========
  /** View venues (available to all authenticated users) */
  VIEW_VENUES = 'VIEW_VENUES',

  /** Create venues (ADMIN only) */
  CREATE_VENUE = 'CREATE_VENUE',

  /** Update venues (ADMIN only) */
  UPDATE_VENUE = 'UPDATE_VENUE',

  /** Delete venues (ADMIN only) */
  DELETE_VENUE = 'DELETE_VENUE',

  // ========== EVENT CATEGORY PERMISSIONS ==========
  /** View event categories (available to all authenticated users) */
  VIEW_EVENT_CATEGORIES = 'VIEW_EVENT_CATEGORIES',

  /** Create event categories (ADMIN only) */
  CREATE_EVENT_CATEGORY = 'CREATE_EVENT_CATEGORY',

  /** Update event categories (ADMIN only) */
  UPDATE_EVENT_CATEGORY = 'UPDATE_EVENT_CATEGORY',

  /** Delete event categories (ADMIN only) */
  DELETE_EVENT_CATEGORY = 'DELETE_EVENT_CATEGORY',

  // ========== PURCHASE PERMISSIONS ==========
  /** Purchase tickets (BUYER only) */
  PURCHASE_TICKET = 'PURCHASE_TICKET',

  /** View own purchases (BUYER for own, ADMIN for all) */
  VIEW_PURCHASES = 'VIEW_PURCHASES',

  /** View all purchases in the system (ADMIN only) */
  VIEW_ALL_PURCHASES = 'VIEW_ALL_PURCHASES',

  /** Cancel purchases (ADMIN only) */
  CANCEL_PURCHASE = 'CANCEL_PURCHASE',

  // ========== USER MANAGEMENT PERMISSIONS ==========
  /** View users (ADMIN only) */
  VIEW_USERS = 'VIEW_USERS',

  /** Create users (ADMIN only) */
  CREATE_USER = 'CREATE_USER',

  /** Update users (ADMIN only) */
  UPDATE_USER = 'UPDATE_USER',

  /** Delete users (ADMIN only) */
  DELETE_USER = 'DELETE_USER',

  /** Assign roles to users (ADMIN only) */
  ASSIGN_ROLES = 'ASSIGN_ROLES',

  // ========== ROLE MANAGEMENT PERMISSIONS ==========
  /** Manage roles (ADMIN only) */
  MANAGE_ROLES = 'MANAGE_ROLES',

  /** Manage permissions (ADMIN only) */
  MANAGE_PERMISSIONS = 'MANAGE_PERMISSIONS',
}
