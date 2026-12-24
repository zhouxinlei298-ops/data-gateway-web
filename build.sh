#! /bin/bash
docker build -t cngongbao-registry.cn-hangzhou.cr.aliyuncs.com/snapshot/data-gateway-web:20250326134400-master-232b37c

docker login -u **** -p **** cngongbao-registry.cn-hangzhou.cr.aliyuncs.com

docker push cngongbao-registry.cn-hangzhou.cr.aliyuncs.com/snapshot/data-gateway-web:20250326134400-master-232b37c

docker rmi cngongbao-registry.cn-hangzhou.cr.aliyuncs.com/snapshot/data-gateway-web:
