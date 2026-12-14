variable "do_token" {
  description = "DigitalOcean API token (generate at cloud.digitalocean.com/account/api/tokens)"
  type        = string
  sensitive   = true
}

variable "ssh_key_fingerprint" {
  description = "Fingerprint of an SSH key already added to your DigitalOcean account (check cloud.digitalocean.com/account/security)"
  type        = string
}

variable "droplet_name" {
  description = "Name for the droplet"
  type        = string
}

variable "region" {
  description = "DigitalOcean region slug (see: https://slugs.do-api.dev)"
  type        = string
}

variable "droplet_size" {
  description = "Droplet size slug (see: https://slugs.do-api.dev)"
  type        = string
}

variable "root_domain" {
  description = "Existing DNS zone hosted on DigitalOcean (e.g. example.com). Referenced read-only; Terraform never creates or destroys this zone, so records it does not manage are left untouched. Leave empty to skip DNS management."
  type        = string
  default     = ""
}

variable "app_subdomain" {
  description = "Subdomain the app is served at, within root_domain (e.g. \"demo\" for demo.example.com). Leave empty to serve at the apex, in which case the apex A record must be managed manually."
  type        = string
  default     = ""
}
