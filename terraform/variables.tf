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

variable "domain_name" {
  description = "Domain name to point at the droplet (e.g. nadimjebali.engineer). Leave empty to skip DNS management."
  type        = string
  default     = ""
}
