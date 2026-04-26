output "droplet_ip" {
  description = "Public IPv4 of the droplet — set this as DO_DROPLET_IP in GitHub Actions Variables"
  value       = digitalocean_droplet.cheebo.ipv4_address
}
